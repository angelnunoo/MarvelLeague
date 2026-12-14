begin;

alter table marvelleague.rooms add column invitation_only boolean not null default false;

create or replace function marvelleague.room_snapshot(room_id uuid, player_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'code', r.code, 'mode', r.mode, 'capacity', r.capacity,
    'asynchronous',r.asynchronous,'invitationOnly',r.invitation_only,'status', r.status, 'round', r.round, 'deadline', r.deadline, 'host', r.host = player_id,
    'active', me.active, 'ready', me.ready, 'rematch', r.rematch,
    'answered', exists(select from marvelleague.room_answers a where a.room = r.id and a.player = player_id and a.round = r.round),
    'members', (select jsonb_agg(jsonb_build_object('handle', p.handle, 'you', m.player = player_id,
      'ready', m.ready, 'active', m.active, 'left', m.left_at is not null,
      'attempts', (select count(*) from marvelleague.room_answers a where a.room = r.id and a.player = m.player),
      'answeredRound', exists(select from marvelleague.room_answers a where a.room = r.id and a.player = m.player and a.round = r.round),
      'team', case when r.mode = 'teams' then m.position % 2 + 1 end,
      'hits', (select count(*) from marvelleague.room_answers a where a.room = r.id and a.player = m.player and a.correct),
      'elapsed', (select coalesce(sum(a.elapsed_ms),0) from marvelleague.room_answers a where a.room = r.id and a.player = m.player)
    ) order by m.position)
      from marvelleague.room_members m join marvelleague.players p on m.player = p.id where m.room = r.id))
    || case when r.status = 'playing' and me.active then (r.questions -> r.round) - 'answer' else '{}'::jsonb end
  from marvelleague.rooms r join marvelleague.room_members me on me.room = r.id
    and me.player = player_id and me.left_at is null where r.id = room_id
$$;

create table marvelleague.room_invitations (
  room uuid references marvelleague.rooms on delete cascade,
  recipient uuid references marvelleague.players on delete cascade,
  expires_at timestamptz not null default statement_timestamp() + interval '1 day',
  response text check (response in ('accepted','declined')),
  primary key (room,recipient)
);
alter table marvelleague.room_invitations enable row level security;
create index ml_room_invites_recipient on marvelleague.room_invitations(recipient);

create function marvelleague.require_room_invitation() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from marvelleague.rooms r
    where r.id = new.room and r.invitation_only and r.host <> new.player
      and not exists (
        select 1 from marvelleague.room_invitations i where i.room = r.id and i.recipient = new.player
          and i.response is null and i.expires_at > statement_timestamp() and marvelleague.may_chat(r.host,new.player)
      )
  ) then raise exception 'Sala no disponible.' using errcode = '42501'; end if;
  return new;
end;
$$;

create trigger ml_require_room_invitation before insert on marvelleague.room_members
for each row execute function marvelleague.require_room_invitation();

create function public.ml_challenge_friends(handles text[], room_mode text, is_async boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare recipients uuid[];
declare recipient_id uuid;
declare new_room uuid;
begin
  if handles is null or array_ndims(handles) is distinct from 1
    or cardinality(handles) not between 1 and 2 or room_mode is null
    or room_mode not in ('duel','last-standing','boss-battle')
    or (room_mode = 'duel' and cardinality(handles) <> 1)
    then raise exception 'El duelo admite dos jugadores. Elige un modo compatible para invitar a dos amistades.'; end if;
  select array_agg(p.id order by p.id) into recipients from marvelleague.players p
  where p.id <> viewer and lower(p.handle) in (select lower(name) from unnest(handles) name);
  if coalesce(cardinality(recipients),0) <> cardinality(handles) then
    raise exception 'Una amistad no está disponible.' using errcode = '42501';
  end if;
  foreach recipient_id in array recipients loop
    perform pg_advisory_xact_lock(hashtextextended(least(viewer,recipient_id)::text || ':' || greatest(viewer,recipient_id)::text,0));
    if not marvelleague.may_chat(viewer,recipient_id) then
      raise exception 'Una amistad no está disponible.' using errcode = '42501';
    end if;
  end loop;
  new_room := (public.ml_create_room(room_mode,(cardinality(recipients)+1)::smallint,is_async)->>'id')::uuid;
  update marvelleague.rooms set invitation_only = true where id = new_room;
  insert into marvelleague.room_invitations(room,recipient)
    select new_room,id from unnest(recipients) id;
  return new_room;
end;
$$;

create function public.ml_room_invitations()
returns table(room uuid, handle text, direction text, status text, expires timestamptz, asynchronous boolean, mode text)
language sql stable security definer set search_path = '' as $$
  with player as materialized (select marvelleague.require_player() as id)
  select r.id,p.handle,case when r.host = viewer.id then 'sent' else 'received' end,
    case when i.response = 'declined' then 'declined'
      when i.response = 'accepted' and r.status = 'finished' then 'finished'
      when i.response = 'accepted' and r.status = 'playing' then 'playing'
      when i.response = 'accepted' then 'accepted'
      when i.expires_at <= statement_timestamp() or r.status <> 'waiting' then 'expired'
      else 'pending' end,
    i.expires_at,r.asynchronous,r.mode
  from marvelleague.room_invitations i join marvelleague.rooms r on r.id = i.room
  cross join player viewer
  join marvelleague.players p on p.id = case when r.host = viewer.id then i.recipient else r.host end
  where viewer.id in (r.host,i.recipient) and marvelleague.may_chat(r.host,i.recipient)
  order by i.expires_at desc,r.id,p.handle limit 100
$$;

create function public.ml_reply_room_invite(room_id uuid, accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare host_id uuid;
declare room_code text;
declare invitation marvelleague.room_invitations;
begin
  select r.host into host_id from marvelleague.rooms r where r.id = room_id;
  if host_id is null or accept is null then raise exception 'Invitación no disponible.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(least(viewer,host_id)::text || ':' || greatest(viewer,host_id)::text,0));
  select r.code into room_code from marvelleague.rooms r where r.id = room_id for update;
  select * into invitation from marvelleague.room_invitations i where i.room = room_id and i.recipient = viewer for update;
  if not found or not marvelleague.may_chat(viewer,host_id) then raise exception 'Invitación no disponible.' using errcode = '42501'; end if;
  if invitation.response = (case when accept then 'accepted' else 'declined' end) then return; end if;
  if invitation.response is not null or invitation.expires_at <= statement_timestamp() then raise exception 'Invitación no disponible.'; end if;
  if accept then perform public.ml_join_room(room_code); end if;
  update marvelleague.room_invitations i set response = case when accept then 'accepted' else 'declined' end
    where i.room = room_id and i.recipient = viewer;
end;
$$;

revoke all on function public.ml_challenge_friends(text[],text,boolean), public.ml_room_invitations(),
  public.ml_reply_room_invite(uuid,boolean) from public, anon, authenticated;
grant execute on function public.ml_challenge_friends(text[],text,boolean), public.ml_room_invitations(),
  public.ml_reply_room_invite(uuid,boolean) to authenticated;

create function public.ml_social_notifications()
returns table(id text, label text, route text)
language sql stable security definer set search_path = '' as $$
  with viewer as materialized (select marvelleague.require_player() as id),
  friendship_events as (
    select 'friend:' || f.first_player || ':' || f.second_player || ':' ||
        coalesce(f.accepted_at,f.created_at) as id,
      case when f.accepted_at is null then p.handle || ' te envió una solicitud'
        else p.handle || ' aceptó tu solicitud' end as label,
      'amigos'::text as route, coalesce(f.accepted_at,f.created_at) as moment
    from viewer v join marvelleague.friendships f on v.id in (f.first_player,f.second_player)
    join marvelleague.players p on p.id = case when v.id = f.first_player then f.second_player else f.first_player end
    where not p.blocked and (f.accepted_at is null and f.requested_by = p.id
      or f.accepted_at >= statement_timestamp() - interval '30 days' and f.requested_by = v.id)
  ), room_events as (
    select distinct on (i.room,i.status) 'room:' || i.room || ':' || i.status as id,
      case when i.status = 'pending' then i.handle || ' te invitó a un reto'
        when i.status = 'accepted' then 'Tu invitación fue aceptada'
        else 'Resultado de un reto disponible' end as label,
      case when i.status = 'pending' then 'amigos/retos' else 'salas/' || i.room end as route,
      i.expires - interval '1 day' as moment
    from public.ml_room_invitations() i
    where (i.direction = 'received' and i.status = 'pending'
      or i.direction = 'sent' and i.status = 'accepted'
      or i.status = 'finished') and i.expires >= statement_timestamp() - interval '30 days'
    order by i.room,i.status,i.expires desc
  )
  select event.id,event.label,event.route
  from (select * from friendship_events union all select * from room_events) event
  order by event.moment desc,event.id limit 30
$$;

revoke all on function public.ml_social_notifications() from public, anon, authenticated;
grant execute on function public.ml_social_notifications() to authenticated;

create function public.ml_compare_friend(target_handle text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare friend uuid;
declare result jsonb;
begin
  select p.id into friend from marvelleague.players p where lower(p.handle) = lower(target_handle);
  if friend is null or not marvelleague.may_chat(viewer,friend) then
    raise exception 'Amistad no disponible.' using errcode = '42501';
  end if;
  with played as (
    select r.id as room, coalesce(r.completed_at,r.round_started) as ended_at,
      mine.hits as hits,theirs.hits as friend_hits,
      case when (mine.hits,-mine.elapsed) > (theirs.hits,-theirs.elapsed) then 'win'
        when (mine.hits,-mine.elapsed) < (theirs.hits,-theirs.elapsed) then 'loss' else 'draw' end as outcome
    from marvelleague.rooms r
    join marvelleague.room_members me on me.room = r.id and me.player = viewer and me.left_at is null
    join marvelleague.room_members other on other.room = r.id and other.player = friend and other.left_at is null
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = viewer having count(*) = 5) mine
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = friend having count(*) = 5) theirs
    where r.mode = 'duel' and r.status = 'finished'
  )
  select jsonb_build_object('wins',count(*) filter (where outcome = 'win'),
    'losses',count(*) filter (where outcome = 'loss'),'draws',count(*) filter (where outcome = 'draw'),
    'recent',coalesce((select jsonb_agg(to_jsonb(recent) order by ended_at desc nulls last,room)
      from (select * from played order by ended_at desc nulls last,room limit 10) recent),'[]'))
  into result from played;
  return result;
end;
$$;

revoke all on function public.ml_compare_friend(text) from public, anon, authenticated;
grant execute on function public.ml_compare_friend(text) to authenticated;

commit;

