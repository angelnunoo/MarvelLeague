begin;

create table marvelleague.friendships (
  first_player uuid references marvelleague.players on delete cascade,
  second_player uuid references marvelleague.players on delete cascade,
  requested_by uuid references marvelleague.players on delete cascade,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (first_player, second_player),
  check (first_player < second_player),
  check (requested_by in (first_player, second_player))
);
create index ml_friendships_second_player on marvelleague.friendships(second_player);
create table marvelleague.blocks (
  blocker uuid references marvelleague.players on delete cascade,
  blocked_player uuid references marvelleague.players on delete cascade,
  primary key (blocker, blocked_player),
  check (blocker <> blocked_player)
);
alter table marvelleague.friendships enable row level security;
alter table marvelleague.blocks enable row level security;

create function public.ml_friends() returns table (handle text, state text)
language sql stable security definer set search_path = '' as $$
  with player as materialized (select marvelleague.require_player() as id),
  related as (
    select case when f.first_player = p.id then f.second_player else f.first_player end as id,
      case when f.accepted_at is not null then 'friend'
           when f.requested_by = p.id then 'sent' else 'received' end as state
    from player p join marvelleague.friendships f on p.id in (f.first_player, f.second_player)
    union all
    select b.blocked_player, 'blocked' from player p join marvelleague.blocks b on b.blocker = p.id
  )
  select u.handle, r.state from related r join marvelleague.players u on u.id = r.id
    where not u.blocked or r.state = 'blocked'
    order by r.state, lower(u.handle)
$$;

create function public.ml_find_players(prefix text) returns table (handle text)
language sql stable security definer set search_path = '' as $$
  with player as materialized (select marvelleague.require_player() as id)
  select u.handle from marvelleague.players u cross join player p
    where prefix ~ '^[A-Za-z0-9_]{3,24}$' and starts_with(lower(u.handle), lower(prefix))
      and u.id <> p.id and not u.blocked
      and not exists (select from marvelleague.blocks b
        where (b.blocker = p.id and b.blocked_player = u.id)
          or (b.blocker = u.id and b.blocked_player = p.id))
    order by lower(u.handle) limit 20
$$;

create function public.ml_friend_action(target_handle text, operation text) returns void
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare target_id uuid;
declare low_id uuid;
declare high_id uuid;
begin
  if target_handle is null or target_handle !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Nombre de usuario inválido.';
  end if;
  select id into target_id from marvelleague.players
    where lower(handle) = lower(target_handle) and id <> player_id
      and (not blocked or operation = 'unblock');
  if not found then raise exception 'Usuario no disponible.'; end if;
  low_id := least(player_id, target_id);
  high_id := greatest(player_id, target_id);
  perform pg_advisory_xact_lock(hashtextextended(low_id::text || ':' || high_id::text, 0));
  if operation = 'block' then
    insert into marvelleague.blocks values (player_id, target_id) on conflict do nothing;
    delete from marvelleague.friendships where first_player = low_id and second_player = high_id;
  elsif operation = 'unblock' then
    delete from marvelleague.blocks where blocker = player_id and blocked_player = target_id;
  elsif operation = 'remove' then
    delete from marvelleague.friendships where first_player = low_id and second_player = high_id;
  elsif operation in ('request', 'accept') then
    if exists (select from marvelleague.blocks b
      where (b.blocker = player_id and b.blocked_player = target_id)
        or (b.blocker = target_id and b.blocked_player = player_id)
    ) then raise exception 'Usuario no disponible.'; end if;
    if operation = 'request' then
      insert into marvelleague.friendships(first_player, second_player, requested_by)
        values (low_id, high_id, player_id) on conflict do nothing;
    else
      update marvelleague.friendships set accepted_at = now()
      where first_player = low_id and second_player = high_id
        and requested_by = target_id and accepted_at is null;
      if not found then raise exception 'No hay una solicitud pendiente de ese usuario.'; end if;
    end if;
  else
    raise exception 'Operación no válida.';
  end if;
end;
$$;

revoke all on function public.ml_friends(), public.ml_find_players(text), public.ml_friend_action(text, text)
  from public, anon, authenticated;
grant execute on function public.ml_friends(), public.ml_find_players(text), public.ml_friend_action(text, text)
  to authenticated;

commit;
