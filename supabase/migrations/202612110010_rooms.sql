begin;

create table marvelleague.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  host uuid not null references marvelleague.players on delete cascade,
  mode text not null check (mode in ('duel','teams','last-standing','boss-battle')),
  capacity smallint not null,
  asynchronous boolean not null,
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  round smallint not null default 0,
  round_started timestamptz,
  deadline timestamptz,
  questions jsonb not null check (jsonb_array_length(questions) = 5),
  created_at timestamptz not null default now(),
  rematch uuid references marvelleague.rooms on delete set null,
  check (case mode when 'duel' then capacity = 2 when 'teams' then capacity in (4,6) else capacity between 2 and 8 end)
);
create table marvelleague.room_members (
  room uuid references marvelleague.rooms on delete cascade,
  player uuid references marvelleague.players on delete cascade,
  position smallint not null,
  ready boolean not null default false,
  active boolean not null default true,
  left_at timestamptz,
  primary key(room,player),
  unique (room,position)
);
create table marvelleague.room_answers (
  room uuid,
  player uuid,
  round smallint not null check (round between 0 and 4),
  correct boolean not null,
  elapsed_ms int not null check (elapsed_ms >= 0),
  primary key (room,player,round),
  foreign key (room,player) references marvelleague.room_members on delete cascade
);
alter table marvelleague.rooms enable row level security;
alter table marvelleague.room_members enable row level security;
alter table marvelleague.room_answers enable row level security;

create table public.ml_room_updates (
  room uuid primary key references marvelleague.rooms on delete cascade,
  revision bigint not null default 1
);
alter table public.ml_room_updates enable row level security;
revoke all on public.ml_room_updates from anon, authenticated;
grant select on public.ml_room_updates to authenticated;

create function public.ml_can_read_room_updates(room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from marvelleague.room_members m join marvelleague.players p on m.player = p.id
    where m.room = room_id and p.id = auth.uid() and m.left_at is null and not p.blocked
  )
$$;
revoke all on function public.ml_can_read_room_updates(uuid) from public, anon, authenticated;
grant execute on function public.ml_can_read_room_updates(uuid) to authenticated;
create policy room_members_read_updates on public.ml_room_updates for select to authenticated
  using (public.ml_can_read_room_updates(room));

alter publication supabase_realtime add table public.ml_room_updates;

create function marvelleague.ping_room(room_id uuid) returns void
language sql set search_path = '' as $$
  insert into public.ml_room_updates as u(room) values(room_id)
  on conflict (room) do update set revision = u.revision + 1
$$;

create function marvelleague.room_interval(asynchronous boolean) returns interval
language sql immutable set search_path = '' as $$
  select case when asynchronous then interval '24 hours' else interval '90 seconds' end
$$;

create function marvelleague.advance_room(room_id uuid) returns void
language plpgsql set search_path = '' as $$
declare current_room marvelleague.rooms;
declare remaining int;
declare alive int;
declare correct_count int;
declare moment timestamptz := statement_timestamp();
begin
  select * into strict current_room from marvelleague.rooms where id = room_id for update;
  if current_room.status <> 'playing' then return; end if;
  select count(*) into remaining from marvelleague.room_members m
    where m.room = room_id and m.active and m.left_at is null and not exists (
      select 1 from marvelleague.room_answers a where a.room = room_id and a.player = m.player and a.round = current_room.round
    );
  if remaining > 0 and moment < current_room.deadline then return; end if;
  if current_room.mode = 'last-standing' then
    update marvelleague.room_members m set active = false
      where m.room = room_id and m.active and not exists (
        select 1 from marvelleague.room_answers a where a.room = room_id and a.player = m.player
          and a.round = current_room.round and a.correct
      );
  end if;
  select count(*) into alive from marvelleague.room_members where room = room_id and active and left_at is null;
  select count(*) into correct_count from marvelleague.room_answers where room = room_id and correct;
  if current_room.round = 4 or alive = 0 or current_room.mode = 'last-standing' and alive <= 1
    or current_room.mode = 'boss-battle' and correct_count >= current_room.capacity * 3 then
    update marvelleague.rooms set status = 'finished', deadline = null where id = room_id;
  else
    update marvelleague.rooms set round = round + 1, round_started = moment,
      deadline = moment + marvelleague.room_interval(asynchronous) where id = room_id;
  end if;
  perform marvelleague.ping_room(room_id);
end;
$$;

create function marvelleague.room_snapshot(room_id uuid, player_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'code', r.code, 'mode', r.mode, 'capacity', r.capacity,
    'status', r.status, 'round', r.round, 'deadline', r.deadline, 'host', r.host = player_id,
    'active', me.active, 'ready', me.ready, 'rematch', r.rematch,
    'answered', exists(select from marvelleague.room_answers a where a.room = r.id and a.player = player_id and a.round = r.round),
    'members', (select jsonb_agg(jsonb_build_object('handle', p.handle, 'you', m.player = player_id,
      'ready', m.ready, 'active', m.active, 'left', m.left_at is not null,
      'team', case when r.mode = 'teams' then m.position % 2 + 1 end,
      'hits', (select count(*) from marvelleague.room_answers a where a.room = r.id and a.player = m.player and a.correct),
      'elapsed', (select coalesce(sum(a.elapsed_ms),0) from marvelleague.room_answers a where a.room = r.id and a.player = m.player)
    ) order by m.position)
      from marvelleague.room_members m join marvelleague.players p on m.player = p.id where m.room = r.id))
    || case when r.status = 'playing' and me.active then (r.questions -> r.round) - 'answer' else '{}'::jsonb end
  from marvelleague.rooms r join marvelleague.room_members me on me.room = r.id
    and me.player = player_id and me.left_at is null where r.id = room_id
$$;

create function public.ml_create_room(room_mode text, member_limit smallint, is_async boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare room_id uuid;
declare challenge jsonb;
declare seed text := gen_random_uuid()::text;
begin
  if room_mode is null or room_mode not in ('duel','teams','last-standing','boss-battle') or is_async is null
    or member_limit is null or member_limit not between 2 and 8 then raise exception 'Configuración de sala inválida.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(player_id::text,0));
  if (select count(*) from marvelleague.rooms where host = player_id and created_at >= now() - interval '1 minute') >= 3 then
    raise exception 'Espera un minuto antes de crear otra sala.';
  end if;
  select jsonb_agg(question order by md5(seed || question::text)) into challenge from marvelleague.generate_endgame(seed) question;
  if not marvelleague.valid_mode(challenge, 5) then raise exception 'Las preguntas de la sala no están disponibles.'; end if;
  insert into marvelleague.rooms(host, mode, capacity, asynchronous, questions)
    values(player_id,room_mode,member_limit,is_async,challenge) returning id into room_id;
  insert into marvelleague.room_members(room,player,position) values(room_id,player_id,0);
  perform marvelleague.ping_room(room_id);
  return marvelleague.room_snapshot(room_id,player_id);
end;
$$;

create function public.ml_join_room(room_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare current_room marvelleague.rooms;
declare position smallint;
begin
  if room_code is null or upper(room_code) !~ '^[A-F0-9]{12}$' then raise exception 'Código de sala inválido.'; end if;
  select * into current_room from marvelleague.rooms where code = upper(room_code) for update;
  if not found then raise exception 'Sala no disponible.'; end if;
  if exists(select from marvelleague.room_members where room = current_room.id and player = player_id and left_at is null) then
    return marvelleague.room_snapshot(current_room.id,player_id);
  end if;
  if current_room.status <> 'waiting' or exists (
    select from marvelleague.room_members m join marvelleague.blocks b
      on (b.blocker = m.player and b.blocked_player = player_id) or (b.blocker = player_id and b.blocked_player = m.player)
    where m.room = current_room.id and m.left_at is null
  ) then raise exception 'Sala no disponible.'; end if;
  if exists(select from marvelleague.room_members where room = current_room.id and player = player_id) then
    raise exception 'Ya abandonaste esta sala.';
  end if;
  select min(n)::smallint into position from generate_series(0,current_room.capacity - 1) n
    where not exists (select from marvelleague.room_members where room = current_room.id and room_members.position = n);
  if position is null then raise exception 'La sala está llena.'; end if;
  insert into marvelleague.room_members(room,player,position) values(current_room.id,player_id,position);
  perform marvelleague.ping_room(current_room.id);
  return marvelleague.room_snapshot(current_room.id,player_id);
end;
$$;

create function public.ml_room_action(room_id uuid, action text, expected_round smallint default null, choice text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare current_room marvelleague.rooms;
declare me marvelleague.room_members;
declare question jsonb;
declare moment timestamptz := statement_timestamp();
declare next_room uuid;
begin
  select * into current_room from marvelleague.rooms where id = room_id for update;
  if not found then raise exception 'Sala no disponible.'; end if;
  select * into me from marvelleague.room_members where room = room_id and player = player_id and left_at is null;
  if not found then raise exception 'Sala no disponible.' using errcode = '42501'; end if;

  if action = 'state' then
    perform marvelleague.advance_room(room_id);
  elsif action = 'ready' and current_room.status = 'waiting' then
    update marvelleague.room_members set ready = not ready where room = room_id and player = player_id;
    perform marvelleague.ping_room(room_id);
  elsif action = 'start' and current_room.status = 'waiting' and current_room.host = player_id then
    if (select count(*) from marvelleague.room_members where room = room_id and ready and left_at is null) <> current_room.capacity then
      raise exception 'Todos los participantes deben estar preparados.';
    end if;
    update marvelleague.rooms set status = 'playing', round_started = moment,
      deadline = moment + marvelleague.room_interval(asynchronous) where id = room_id;
    perform marvelleague.ping_room(room_id);
  elsif action = 'answer' and current_room.status = 'playing' and me.active then
    if expected_round is distinct from current_room.round or moment >= current_room.deadline then
      perform marvelleague.advance_room(room_id);
      return marvelleague.room_snapshot(room_id,player_id);
    end if;
    question := current_room.questions -> current_room.round;
    if choice is null or length(choice) > 250 or not ((question->'options') ? choice) then raise exception 'Respuesta inválida.'; end if;
    insert into marvelleague.room_answers values(room_id,player_id,current_room.round,
      (question->>'answer') = choice, greatest(0,extract(epoch from moment - current_room.round_started) * 1000)::integer)
      on conflict do nothing;
    if found then perform marvelleague.ping_room(room_id); end if;
    perform marvelleague.advance_room(room_id);
  elsif action = 'leave' then
    if current_room.status = 'waiting' and current_room.host <> player_id then
      delete from marvelleague.room_members where room = room_id and player = player_id;
    else
      update marvelleague.room_members set active = false, left_at = moment where room = room_id and player = player_id;
      if current_room.status = 'waiting' then update marvelleague.rooms set status = 'finished' where id = room_id; end if;
      perform marvelleague.advance_room(room_id);
    end if;
    perform marvelleague.ping_room(room_id);
    return null;
  elsif action = 'rematch' and current_room.status = 'finished' and current_room.host = player_id then
    next_room := current_room.rematch;
    if next_room is null then
      next_room := (public.ml_create_room(current_room.mode,current_room.capacity,current_room.asynchronous)->>'id')::uuid;
      update marvelleague.rooms set rematch = next_room where id = room_id;
      perform marvelleague.ping_room(room_id);
    end if;
    return marvelleague.room_snapshot(next_room,player_id);
  elsif action = 'join-rematch' and current_room.status = 'finished' and current_room.rematch is not null then
    return public.ml_join_room((select code from marvelleague.rooms where id = current_room.rematch));
  elsif action = 'answer' and current_room.status = 'finished' then
    return marvelleague.room_snapshot(room_id,player_id);
  else
    raise exception 'La operación no está disponible en esta sala.';
  end if;
  return marvelleague.room_snapshot(room_id,player_id);
end;
$$;

revoke all on function public.ml_create_room(text,smallint,boolean), public.ml_join_room(text),
  public.ml_room_action(uuid,text,smallint,text) from public, anon, authenticated;
grant execute on function public.ml_create_room(text,smallint,boolean), public.ml_join_room(text),
  public.ml_room_action(uuid,text,smallint,text) to authenticated;
commit;
