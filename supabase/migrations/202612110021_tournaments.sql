begin;

create table marvelleague.tournaments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 50),
  owner uuid not null references marvelleague.players,
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  best_of smallint not null check (best_of in (1,3,5)),
  phase text not null default 'waiting' check (phase in ('waiting','active','finished')),
  champion uuid references marvelleague.players,
  created_at timestamptz not null default now()
);
create table marvelleague.tournament_players (
  tournament uuid references marvelleague.tournaments on delete cascade,
  player uuid references marvelleague.players on delete cascade,
  primary key (tournament,player)
);
create table marvelleague.tournament_matches (
  id uuid primary key default gen_random_uuid(),
  tournament uuid not null references marvelleague.tournaments on delete cascade,
  round int not null check (round between 1 and 5),
  slot int not null check (slot between 0 and 15),
  first_player uuid references marvelleague.players,
  second_player uuid references marvelleague.players,
  winner uuid references marvelleague.players,
  done boolean not null default false,
  unique(tournament,round,slot)
);
create table marvelleague.tournament_games (
  match uuid references marvelleague.tournament_matches on delete cascade,
  room uuid primary key references marvelleague.rooms on delete cascade,
  game_index smallint not null check (game_index > 0),
  processed boolean not null default false,
  winner uuid references marvelleague.players,
  unique(match,game_index)
);
alter table marvelleague.tournaments enable row level security;
alter table marvelleague.tournament_players enable row level security;
alter table marvelleague.tournament_matches enable row level security;
alter table marvelleague.tournament_games enable row level security;

create function marvelleague.guard_tournament_room()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists(select from marvelleague.tournament_games g join marvelleague.tournament_matches m on m.id = g.match
    where g.room = new.room and new.player not in (m.first_player,m.second_player)) then
    raise exception 'Esta sala está reservada a su eliminatoria.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger ml_tournament_room_guard before insert on marvelleague.room_members for each row
execute function marvelleague.guard_tournament_room();

create function marvelleague.tournament_forfeit()
returns trigger language plpgsql set search_path = '' as $$
begin
  if not exists(select from marvelleague.tournament_games where room = old.room) then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  if tg_op = 'DELETE' then
    if pg_trigger_depth() > 1 then return old; end if;
    update marvelleague.room_members set active = false,left_at = statement_timestamp()
    where room = old.room and player = old.player;
    return null;
  end if;
  if old.left_at is null and new.left_at is not null then
    update marvelleague.rooms set status = 'finished', deadline = null where id = new.room and status <> 'finished';
    perform marvelleague.ping_room(new.room);
  end if;
  return new;
end;
$$;
create trigger ml_tournament_forfeit before delete or update of left_at on marvelleague.room_members
for each row execute function marvelleague.tournament_forfeit();
create function marvelleague.finalize_tournament_game(room_id uuid, first_id uuid, second_id uuid) returns uuid
language sql stable set search_path = '' as $$
  with scores as (
    select member.player, member.left_at is not null or p.blocked as absent,
      count(a.round) as attempts, count(a.round) filter(where a.correct) as hits,
      coalesce(sum(a.elapsed_ms),0) as elapsed
    from marvelleague.room_members member join marvelleague.players p on p.id = member.player
    left join marvelleague.room_answers a on a.room = member.room and a.player = member.player
    where member.room = room_id and member.player in (first_id,second_id)
    group by member.player, member.left_at, p.blocked
  ), placed as (
    select player,rank() over(order by absent,hits desc,attempts,elapsed) place from scores
  )
  select case when count(*) = 1 then min(player::text)::uuid end from placed where place = 1
$$;

create function marvelleague.refresh_tournament(tournament_id uuid) returns void
language plpgsql set search_path = '' as $$
declare contest marvelleague.tournaments;
declare item marvelleague.tournament_matches;
declare series_game marvelleague.tournament_games;
declare upstream marvelleague.tournament_matches;
declare downstream marvelleague.tournament_matches;
declare winner_id uuid;
begin
  select * into strict contest from marvelleague.tournaments where id = tournament_id for update;
  if contest.phase <> 'active' then return; end if;
  for item in select * from marvelleague.tournament_matches where tournament = tournament_id order by round,slot loop
    if item.done then continue; end if;
    if item.round > 1 and item.first_player is null and item.second_player is null then
      select * into upstream from marvelleague.tournament_matches where tournament = tournament_id and round = item.round - 1 and slot = item.slot * 2;
      select * into downstream from marvelleague.tournament_matches where tournament = tournament_id and round = item.round - 1 and slot = item.slot * 2 + 1;
      if not (upstream.done and downstream.done) then continue; end if;
      update marvelleague.tournament_matches set first_player = upstream.winner,second_player = downstream.winner
        where id = item.id returning * into item;
    end if;
    if item.first_player is null or item.second_player is null then
      update marvelleague.tournament_matches set done = true,winner = coalesce(item.first_player,item.second_player) where id = item.id;
      continue;
    end if;
    for series_game in select * from marvelleague.tournament_games where match = item.id and not processed loop
      perform marvelleague.advance_room(series_game.room);
      if (select status from marvelleague.rooms where id = series_game.room) = 'finished' then
        winner_id := marvelleague.finalize_tournament_game(series_game.room,item.first_player,item.second_player);
        update marvelleague.tournament_games set winner = winner_id,processed = true where room = series_game.room;
        if winner_id is not null and exists(select from marvelleague.room_members where room = series_game.room and left_at is not null) then
          update marvelleague.tournament_matches set done = true,winner = winner_id where id = item.id;
          exit;
        end if;
      end if;
    end loop;
    select g.winner into winner_id from marvelleague.tournament_games g
      where g.match = item.id and g.winner is not null group by g.winner having count(*) > contest.best_of / 2 limit 1;
    if found then update marvelleague.tournament_matches set done = true,winner = winner_id where id = item.id; end if;
  end loop;
  select winner into winner_id from marvelleague.tournament_matches
    where tournament = tournament_id and done and round = (select max(round) from marvelleague.tournament_matches where tournament = tournament_id);
  if found then update marvelleague.tournaments set phase = 'finished',champion = winner_id where id = tournament_id; end if;
end;
$$;

create function public.ml_tournament_action(command text, payload jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare contest marvelleague.tournaments;
declare tournament_id uuid;
declare item marvelleague.tournament_matches;
declare players uuid[];
declare size int := 2;
declare levels int := 1;
declare level int;
declare slot_index int;
declare room_id uuid;
declare seed text := gen_random_uuid()::text;
declare questions jsonb;
declare next_game smallint;
begin
  if command = 'create' then
    perform pg_advisory_xact_lock(hashtextextended('tourney:' || viewer,0));
    if (select count(*) from marvelleague.tournaments where owner = viewer and created_at > now() - interval '1 minute') >= 2 then
      raise exception 'Espera un minuto antes de crear otro torneo.';
    end if;
    insert into marvelleague.tournaments(name,owner,best_of) values(trim(payload->>'name'),viewer,(payload->>'bestOf')::smallint)
      returning * into contest;
    insert into marvelleague.tournament_players values(contest.id,viewer);
  elsif command = 'join' then
    select * into contest from marvelleague.tournaments where code = upper(trim(payload->>'code')) for update;
    if not found or contest.phase <> 'waiting' then raise exception 'Torneo no disponible.'; end if;
    if (select count(*) from marvelleague.tournament_players where tournament = contest.id) >= 32 then raise exception 'Torneo completo.'; end if;
    insert into marvelleague.tournament_players values(contest.id,viewer) on conflict do nothing;
  else
    tournament_id := (payload->>'id')::uuid;
    select * into contest from marvelleague.tournaments where id = tournament_id for update;
    if not found or not exists(select from marvelleague.tournament_players where tournament = contest.id and player = viewer) then
      raise exception 'Torneo no disponible.' using errcode = '42501';
    end if;
    if command = 'start' and contest.owner = viewer and contest.phase = 'waiting' then
      select array_agg(t.player order by md5(contest.id::text || t.player::text)) into players
      from marvelleague.tournament_players t join marvelleague.players p on p.id = t.player and not p.blocked where t.tournament = contest.id;
      if coalesce(cardinality(players),0) < 2 then raise exception 'Se requieren dos o más participantes.'; end if;
      while size < cardinality(players) loop size := size * 2; levels := levels + 1; end loop;
      for level in 1..levels loop
        for slot_index in 0..(size / (2 ^ level)::int - 1) loop
          insert into marvelleague.tournament_matches(tournament,round,slot,first_player,second_player)
          values(contest.id,level,slot_index,
            case when level = 1 then players[slot_index + 1] end,
            case when level = 1 then players[size - slot_index] end);
        end loop;
      end loop;
      update marvelleague.tournaments set phase = 'active' where id = contest.id;
      perform marvelleague.refresh_tournament(contest.id);
    elsif command = 'match' and contest.phase = 'active' then
      perform marvelleague.refresh_tournament(contest.id);
      select * into item from marvelleague.tournament_matches where tournament = contest.id
        and not done and first_player is not null and second_player is not null
        and viewer in(first_player,second_player) order by round,slot limit 1;
      if not found then raise exception 'No tienes una eliminatoria lista.'; end if;
      select room into room_id from marvelleague.tournament_games where match = item.id and not processed;
      if room_id is null then
        select coalesce(max(game_index),0) + 1 into next_game from marvelleague.tournament_games where match = item.id;
        select jsonb_agg(q order by md5(seed || q::text)) into questions from marvelleague.generate_endgame(seed) q;
        if not marvelleague.valid_mode(questions,5) then raise exception 'Contenido competitivo no disponible.'; end if;
        insert into marvelleague.rooms(host,mode,capacity,asynchronous,questions)
          values(item.first_player,'duel',2,false,questions) returning id into room_id;
        insert into marvelleague.tournament_games(match,room,game_index) values(item.id,room_id,next_game);
        insert into marvelleague.room_members(room,player,position) values(room_id,item.first_player,0),(room_id,item.second_player,1);
        perform marvelleague.ping_room(room_id);
      end if;
      return jsonb_build_object('room',room_id);
    elsif command = 'state' then
      perform marvelleague.refresh_tournament(contest.id);
    else raise exception 'Operación de torneo no disponible.';
    end if;
  end if;
  return jsonb_build_object('id',contest.id);
end;
$$;

create function public.ml_tournaments() returns table(id uuid,name text,phase text)
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
begin
  return query select t.id,t.name,t.phase from marvelleague.tournaments t
  join marvelleague.tournament_players p on p.tournament = t.id and p.player = viewer order by t.created_at desc;
end;
$$;

create function public.ml_tournament(tournament_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare result jsonb;
begin
  if not exists (select from marvelleague.tournament_players where tournament = tournament_id and player = viewer) then
    raise exception 'Torneo no disponible.' using errcode = '42501'; end if;
  perform marvelleague.refresh_tournament(tournament_id);
  select jsonb_build_object('id',t.id,'name',t.name,'host',t.owner = viewer,'phase',t.phase,'bestOf',t.best_of,
    'code',case when t.owner = viewer and t.phase = 'waiting' then t.code end, 'champion',champion.handle,
    'participants',(select jsonb_agg(p.handle order by p.handle) from marvelleague.tournament_players m
      join marvelleague.players p on p.id = m.player where m.tournament = t.id),
    'matches',coalesce((select jsonb_agg(jsonb_build_object('round',m.round,'slot',m.slot,'first',a.handle,'second',b.handle,
      'done',m.done,'winner',w.handle,'yours',viewer in(m.first_player,m.second_player),
      'aWins',(select count(*) from marvelleague.tournament_games g where g.match = m.id and g.winner = m.first_player),
      'bWins',(select count(*) from marvelleague.tournament_games g where g.match = m.id and g.winner = m.second_player))
      order by m.round,m.slot) from marvelleague.tournament_matches m
      left join marvelleague.players a on a.id = m.first_player left join marvelleague.players b on b.id = m.second_player
      left join marvelleague.players w on w.id = m.winner where m.tournament = t.id),'[]'::jsonb)
  ) into result from marvelleague.tournaments t left join marvelleague.players champion on champion.id = t.champion where t.id = tournament_id;
  return result;
end;
$$;

revoke all on function public.ml_tournament_action(text,jsonb), public.ml_tournaments(), public.ml_tournament(uuid) from public, anon, authenticated;
grant execute on function public.ml_tournament_action(text,jsonb), public.ml_tournaments(), public.ml_tournament(uuid) to authenticated;
commit;
