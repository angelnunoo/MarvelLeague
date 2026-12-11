begin;

create schema marvelleague;
revoke all on schema marvelleague from public, anon, authenticated;

create table marvelleague.sources (
  id bigint generated always as identity primary key,
  url text unique not null,
  reviewed_on date not null
);
create table marvelleague.films (
  title text primary key,
  us_release date unique not null,
  phase smallint not null check (phase > 0),
  source_id bigint not null references marvelleague.sources
);
create table marvelleague.invites (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '7 days',
  redeemed_at timestamptz
);
create table marvelleague.players (
  id uuid primary key references auth.users on delete cascade,
  handle text not null check (handle ~ '^[A-Za-z0-9_]{3,24}$'),
  blocked boolean not null default false
);
create unique index ml_unique_handle on marvelleague.players (lower(handle));
create table marvelleague.admins (
  id uuid primary key references auth.users on delete cascade
);
create unique index ml_single_admin on marvelleague.admins ((true));
create table marvelleague.audit (
  id bigint generated always as identity primary key,
  actor uuid,
  action text not null,
  occurred_at timestamptz not null default now()
);
create table marvelleague.daily (
  day date primary key,
  version int not null default 1,
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) = 10)
);
create table marvelleague.generation_log (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  day date not null,
  published integer not null check (published >= 0)
);
create table marvelleague.quiz_attempts (
  player uuid references marvelleague.players on delete cascade,
  day date references marvelleague.daily,
  question_index int not null default 0 check (question_index between 0 and 10),
  hits int not null default 0 check (hits between 0 and question_index),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  points int generated always as (hits * 100) stored,
  primary key (player, day),
  check ((completed_at is not null) = (question_index = 10))
);

alter table marvelleague.sources enable row level security;
alter table marvelleague.films enable row level security;
alter table marvelleague.invites enable row level security;
alter table marvelleague.players enable row level security;
alter table marvelleague.admins enable row level security;
alter table marvelleague.audit enable row level security;
alter table marvelleague.daily enable row level security;
alter table marvelleague.generation_log enable row level security;
alter table marvelleague.quiz_attempts enable row level security;

create function marvelleague.madrid_day(moment timestamptz) returns date
language sql stable set search_path = '' as $$
  select (moment at time zone 'Europe/Madrid')::date
$$;

create function marvelleague.generate_quiz(target date) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_agg(
    jsonb_build_object('prompt', '¿A qué fase pertenece ' || title || '?',
      'options', jsonb_build_array('Fase 1', 'Fase 2', 'Fase 3'),
      'answer', 'Fase ' || phase)
    order by seed, title)
  from (
    select title, phase, md5(target || ':quiz:v1:' || title) as seed
    from marvelleague.films where phase between 1 and 3
    order by seed, title limit 10
  ) as chosen
$$;

create function marvelleague.prepare_quiz(first_day date) returns integer
language plpgsql set search_path = '' as $$
declare inserted integer;
begin
  insert into marvelleague.daily(day, questions)
    select first_day + offset_days, marvelleague.generate_quiz(first_day + offset_days)
    from generate_series(0, 7) as days(offset_days)
    on conflict do nothing;
  get diagnostics inserted = row_count;
  insert into marvelleague.generation_log(day, published) values (first_day, inserted);
  return inserted;
end;
$$;

create function marvelleague.require_player() returns uuid
language plpgsql stable set search_path = '' as $$
declare player_id uuid := auth.uid();
begin
  if player_id is null or not exists (
    select 1 from marvelleague.players where id = player_id and not blocked
  ) then raise exception 'Se requiere una cuenta activa con invitación.' using errcode = '42501'; end if;
  return player_id;
end;
$$;

create function public.ml_join(invite text, handle text) returns void
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := auth.uid();
begin
  if player_id is null or not exists (
    select 1 from auth.users where id = player_id and email_confirmed_at is not null
  ) then raise exception 'Confirma tu correo para acceder.' using errcode = '42501'; end if;
  if invite is null or length(invite) not between 32 and 100 or handle is null or handle !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Invitación o nombre de usuario inválido.';
  end if;
  update marvelleague.invites set redeemed_at = now()
    where token_hash = encode(sha256(convert_to(invite, 'UTF8')), 'hex')
      and redeemed_at is null and expires_at > now();
  if not found then raise exception 'Invitación inválida o caducada.'; end if;
  insert into marvelleague.players(id, handle) values (player_id, ml_join.handle);
end;
$$;

create function public.ml_create_invite() returns text
language plpgsql security definer set search_path = '' as $$
declare token text;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2' or not exists (
    select 1 from marvelleague.admins a join auth.users u on u.id = a.id
    where a.id = auth.uid() and lower(u.email) = 'angelnuunoo@gmail.com' and u.email_confirmed_at is not null
  ) then raise exception 'Se requiere la cuenta administradora con MFA.' using errcode = '42501'; end if;
  token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into marvelleague.invites(token_hash) values (encode(sha256(convert_to(token, 'UTF8')), 'hex'));
  insert into marvelleague.audit(actor, action) values (auth.uid(), 'invite_created');
  return token;
end;
$$;

create function marvelleague.quiz_snapshot(attempt marvelleague.quiz_attempts, challenge jsonb) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('index', attempt.question_index, 'total', 10)
    || case when attempt.completed_at is not null then jsonb_build_object('score', attempt.points)
    else (challenge -> attempt.question_index) - 'answer' end
$$;

create function public.ml_quiz_start() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge jsonb;
declare attempt marvelleague.quiz_attempts;
begin
  select questions into challenge from marvelleague.daily where day = today;
  if not found then raise exception 'El Quiz diario todavía no está disponible.'; end if;
  insert into marvelleague.quiz_attempts(player, day) values (player_id, today) on conflict do nothing;
  select * into strict attempt from marvelleague.quiz_attempts where player = player_id and day = today;
  return marvelleague.quiz_snapshot(attempt, challenge) || jsonb_build_object('day', today);
end;
$$;

create function public.ml_quiz_answer(challenge_day date, question_index int, choice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge jsonb;
declare question jsonb;
declare attempt marvelleague.quiz_attempts;
declare correct boolean;
begin
  if challenge_day is distinct from today then raise exception 'El desafío ha cambiado. Vuelve a abrir el diario.'; end if;
  select q.* into attempt from marvelleague.quiz_attempts q where player = player_id and day = today for update;
  if not found then raise exception 'Abre el desafío antes de responder.'; end if;
  select questions into strict challenge from marvelleague.daily where day = today;
  if attempt.completed_at is not null or attempt.question_index is distinct from ml_quiz_answer.question_index then
    return marvelleague.quiz_snapshot(attempt, challenge) || jsonb_build_object('day', today);
  end if;
  question := challenge -> attempt.question_index;
  if choice is null or length(choice) > 40 or not ((question -> 'options') ? choice) then raise exception 'Respuesta inválida.'; end if;
  correct := (question ->> 'answer') = choice;
  update marvelleague.quiz_attempts q
    set question_index = q.question_index + 1,
        hits = q.hits + correct::integer,
        completed_at = case when q.question_index = 9 then statement_timestamp() end
    where q.player = player_id and q.day = today returning q.* into attempt;
  return marvelleague.quiz_snapshot(attempt, challenge) || jsonb_build_object('day', today, 'previousCorrect', correct);
end;
$$;

create function public.ml_ranking() returns table (handle text, points bigint)
language plpgsql stable security definer set search_path = '' as $$
declare today date := marvelleague.madrid_day(statement_timestamp());
declare month_start date := date_trunc('month', today::timestamp)::date;
begin
  perform marvelleague.require_player();
  return query select p.handle, sum(q.points) from marvelleague.quiz_attempts q
    join marvelleague.players p on p.id = q.player and not p.blocked
    where q.completed_at is not null and q.day >= month_start and q.day < month_start + interval '1 month'
    group by p.handle order by sum(q.points) desc, p.handle limit 100;
end;
$$;

revoke all on function public.ml_join(text, text), public.ml_create_invite(), public.ml_quiz_start(),
  public.ml_quiz_answer(date, integer, text), public.ml_ranking() from public, anon, authenticated;
grant execute on function public.ml_join(text, text), public.ml_create_invite(), public.ml_quiz_start(),
  public.ml_quiz_answer(date, integer, text), public.ml_ranking() to authenticated;

commit;
