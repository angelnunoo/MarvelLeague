begin;

create function marvelleague.require_admin() returns uuid
language plpgsql stable set search_path = '' as $$
declare viewer uuid := auth.uid();
begin
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' or not exists (
    select 1 from marvelleague.admins a join auth.users u on u.id = a.id
    where a.id = viewer and lower(u.email) = 'angelnuunoo@gmail.com' and u.email_confirmed_at is not null
  ) then raise exception 'Se requiere la cuenta administradora con MFA.' using errcode = '42501'; end if;
  return viewer;
end;
$$;

create table marvelleague.reports (
  id bigint generated always as identity primary key,
  reporter uuid references marvelleague.players on delete set null,
  message_id bigint,
  body text not null,
  reason text not null check (char_length(reason) between 4 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (reporter,message_id)
);
alter table marvelleague.reports enable row level security;

create function public.ml_report_message(message_id bigint, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare message public.ml_messages;
begin
  select m.* into message from public.ml_messages m where m.id = message_id and m.recipient = viewer;
  if not found or reason is null or char_length(trim(reason)) not between 4 and 500 then raise exception 'Reporte no válido.'; end if;
  insert into marvelleague.reports(reporter,message_id,body,reason) values (viewer,message.id,message.body,trim(reason))
    on conflict do nothing;
end;
$$;

create function public.ml_admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := marvelleague.madrid_day(statement_timestamp());
begin
  perform marvelleague.require_admin();
  return jsonb_build_object(
    'users', (select count(*) from marvelleague.players),
    'attempts', (select count(*) from marvelleague.quiz_attempts) + (select count(*) from marvelleague.mode_attempts),
    'rooms', (select count(*) from marvelleague.rooms),
    'todayModes', (select count(*) + 1 from marvelleague.mode_challenges where day = today),
    'reports', coalesce((select jsonb_agg(to_jsonb(r)) from (select id, body, reason, created_at from marvelleague.reports
      where resolved_at is null order by id desc limit 30) r),'[]'::jsonb),
    'runs', coalesce((select jsonb_agg(to_jsonb(r)) from (select game, day, outcome, detail from marvelleague.mode_runs
      order by id desc limit 30) r),'[]'::jsonb),
    'audit', coalesce((select jsonb_agg(to_jsonb(a)) from (select action, occurred_at from marvelleague.audit order by id desc limit 30) a),'[]'::jsonb),
    'players', coalesce((select jsonb_agg(to_jsonb(p)) from (select handle, blocked from marvelleague.players order by lower(handle) limit 100) p),'[]'::jsonb)
  );
end;
$$;

create function public.ml_admin_action(command text, payload jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_admin();
declare game_id text := payload->>'game';
declare snapshot jsonb;
declare question jsonb;
declare report_id bigint;
begin
  case command
    when 'block', 'unblock' then
      update marvelleague.players p set blocked = command = 'block'
      where lower(p.handle) = lower(payload->>'handle') and p.id <> viewer;
      if not found then raise exception 'Jugador no disponible.'; end if;
    when 'retry' then
      perform marvelleague.prepare_quiz(marvelleague.madrid_day(statement_timestamp()));
      perform marvelleague.prepare_modes(marvelleague.madrid_day(statement_timestamp()));
    when 'resolve' then
      report_id := (payload->>'id')::bigint;
      update marvelleague.reports set resolved_at = now() where id = report_id and resolved_at is null;
      if not found then raise exception 'Reporte no disponible.'; end if;
    when 'add-question' then
      if game_id is null or game_id not in ('emoji','locations','post-credits','quotes','missing-hero') then raise exception 'Modalidad editorial inválida.'; end if;
      question := payload->'question';
      snapshot := jsonb_build_array(question);
      if not marvelleague.valid_mode(snapshot,1) or length(question->>'prompt') > 300
        or jsonb_array_length(question->'options') not between 2 and 6
        or exists (select from jsonb_array_elements_text(question->'options') option where length(option) not between 1 and 200)
      then raise exception 'Pregunta inválida.'; end if;
      insert into marvelleague.daily_question_bank(game,question) values(game_id,question) on conflict do nothing;
    else raise exception 'Operación de administración no válida.';
  end case;
  insert into marvelleague.audit(actor,action) values(viewer,'admin:' || command);
end;
$$;

revoke all on function public.ml_report_message(bigint,text), public.ml_admin_overview(),
  public.ml_admin_action(text,jsonb) from public, anon, authenticated;
grant execute on function public.ml_report_message(bigint,text), public.ml_admin_overview(),
  public.ml_admin_action(text,jsonb) to authenticated;
commit;
