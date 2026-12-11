begin;

create table marvelleague.alliances (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 40),
  description text not null default '' check (char_length(description) <= 240),
  crest text not null default 'shield' check (crest in ('shield','star','flame')),
  owner uuid not null references marvelleague.players,
  war_code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))
);
create unique index ml_alliance_name on marvelleague.alliances(lower(name));
create table marvelleague.alliance_members (
  alliance uuid references marvelleague.alliances on delete cascade,
  player uuid references marvelleague.players on delete cascade,
  manager boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key(alliance,player)
);
create index ml_alliance_members_player on marvelleague.alliance_members(player);
alter table marvelleague.alliances enable row level security;
alter table marvelleague.alliance_members enable row level security;

create function marvelleague.alliance_limit(viewer uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('alliance:' || viewer,0));
  if (select count(*) from marvelleague.alliance_members where player = viewer) >= 8 then
    raise exception 'Ya perteneces a ocho alianzas.';
  end if;
end;
$$;

create function public.ml_alliances() returns table(id uuid,name text,crest text)
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
begin
  return query select a.id,a.name,a.crest from marvelleague.alliances a
    join marvelleague.alliance_members m on m.alliance = a.id and m.player = viewer order by lower(a.name);
end;
$$;

create function public.ml_alliance(alliance_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare result jsonb;
declare start_day date := date_trunc('month',marvelleague.madrid_day(statement_timestamp())::timestamp)::date;
begin
  with scores as (
    select player,points from marvelleague.quiz_attempts where completed_at is not null and day >= start_day
    union all select player,points from marvelleague.mode_attempts where finished_at is not null and day >= start_day
    union all select player,points from marvelleague.guesser_attempts where completed_at is not null and day >= start_day
  ), total as (select player,sum(points) as points from scores group by player)
  select jsonb_build_object('id',a.id,'name',a.name,'description',a.description,'crest',a.crest,
    'owner',a.owner = viewer, 'manager',me.manager, 'warCode',a.war_code, 'code',case when me.manager or a.owner = viewer then a.code end,
    'members',(select jsonb_agg(jsonb_build_object('handle',p.handle,'self',p.id = viewer,'owner',p.id = a.owner,
      'manager',m.manager,'points',coalesce(t.points,0)) order by coalesce(t.points,0) desc,p.handle)
      from marvelleague.alliance_members m join marvelleague.players p on m.player = p.id and not p.blocked
      left join total t on t.player = p.id where m.alliance = a.id)
  ) into result from marvelleague.alliances a join marvelleague.alliance_members me on me.alliance = a.id and me.player = viewer
  where a.id = alliance_id;
  if result is null then raise exception 'Alianza no disponible.' using errcode = '42501'; end if;
  return result;
end;
$$;

create function public.ml_alliance_action(command text, payload jsonb default '{}'::jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare alliance_id uuid;
declare current_alliance marvelleague.alliances;
declare elevated boolean;
declare target uuid;
begin
  if command = 'create' then
    perform marvelleague.alliance_limit(viewer);
    insert into marvelleague.alliances(name,description,crest,owner)
      values(trim(payload->>'name'),coalesce(trim(payload->>'description'),''),coalesce(payload->>'crest','shield'),viewer)
      returning id into alliance_id;
    insert into marvelleague.alliance_members(alliance,player,manager) values(alliance_id,viewer,true);
    return alliance_id;
  elsif command = 'join' then
    perform marvelleague.alliance_limit(viewer);
    select id into alliance_id from marvelleague.alliances where code = upper(trim(payload->>'code')) for update;
    if not found then raise exception 'Código de alianza no válido.'; end if;
    insert into marvelleague.alliance_members(alliance,player) values(alliance_id,viewer) on conflict do nothing;
    return alliance_id;
  end if;

  alliance_id := (payload->>'alliance')::uuid;
  select * into current_alliance from marvelleague.alliances where id = alliance_id for update;
  select manager or current_alliance.owner = viewer into elevated from marvelleague.alliance_members where alliance = alliance_id and player = viewer;
  if not found then raise exception 'Alianza no disponible.' using errcode = '42501'; end if;
  if command = 'leave' then
    if current_alliance.owner = viewer then raise exception 'Transfiere primero la propiedad de la alianza.'; end if;
    delete from marvelleague.alliance_members where alliance = alliance_id and player = viewer;
    return null;
  end if;
  if not elevated then raise exception 'Se requieren permisos de administración de la alianza.' using errcode = '42501'; end if;
  if command = 'edit' then
    update marvelleague.alliances set name = trim(payload->>'name'), description = coalesce(trim(payload->>'description'),''),
      crest = coalesce(payload->>'crest','shield') where id = alliance_id;
  elsif command = 'rotate-code' then
    update marvelleague.alliances set code = default where id = alliance_id;
  elsif command in ('kick','promote','demote','transfer') then
    select p.id into target from marvelleague.players p join marvelleague.alliance_members m on m.player = p.id
      where lower(p.handle) = lower(payload->>'handle') and m.alliance = alliance_id and p.id <> current_alliance.owner;
    if target is null then raise exception 'Integrante no disponible.'; end if;
    if command = 'kick' then
      if current_alliance.owner <> viewer and exists(select from marvelleague.alliance_members m where m.alliance = alliance_id and m.player = target and m.manager)
      then raise exception 'Solo el propietario puede expulsar a un administrador.'; end if;
      delete from marvelleague.alliance_members where alliance = alliance_id and player = target;
    elsif current_alliance.owner = viewer then
      update marvelleague.alliance_members set manager = command <> 'demote' where alliance = alliance_id and player = target;
      if command = 'transfer' then
        update marvelleague.alliances set owner = target where id = alliance_id;
        update marvelleague.alliance_members set manager = false where alliance = alliance_id and player = viewer;
      end if;
    else raise exception 'Solo el propietario puede cambiar los roles.';
    end if;
  else raise exception 'Operación de alianza desconocida.';
  end if;
  return alliance_id;
end;
$$;

create table public.ml_alliance_messages (
  id bigint generated always as identity primary key,
  alliance uuid not null references marvelleague.alliances on delete cascade,
  sender uuid not null references marvelleague.players on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default statement_timestamp()
);
create index ml_alliance_messages_feed on public.ml_alliance_messages(alliance,id desc);
alter table public.ml_alliance_messages enable row level security;
revoke all on public.ml_alliance_messages from anon, authenticated;
grant select on public.ml_alliance_messages to authenticated;

create function public.ml_alliance_reader(alliance_id uuid, sender_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from marvelleague.alliance_members m join marvelleague.players p on p.id = m.player and not p.blocked
    where m.alliance = alliance_id and m.player = auth.uid())
  and not exists(select from marvelleague.blocks b where (b.blocker = sender_id and b.blocked_player = auth.uid())
    or (b.blocked_player = sender_id and b.blocker = auth.uid()))
$$;
revoke all on function public.ml_alliance_reader(uuid,uuid) from public, anon, authenticated;
grant execute on function public.ml_alliance_reader(uuid,uuid) to authenticated;
create policy ml_alliance_message_members on public.ml_alliance_messages for select to authenticated
  using(public.ml_alliance_reader(alliance,sender));
alter publication supabase_realtime add table public.ml_alliance_messages;

create function public.ml_alliance_chat(alliance_id uuid, message_body text default null)
returns table(id bigint, handle text, body text, sent_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
begin
  if not public.ml_alliance_reader(alliance_id,viewer) then raise exception 'Alianza no disponible.' using errcode = '42501'; end if;
  if message_body is not null then
    perform pg_advisory_xact_lock(hashtextextended('alliance-chat:' || viewer,0));
    if char_length(trim(message_body)) not between 1 and 1000 then raise exception 'Escribe un mensaje válido.'; end if;
    if (select count(*) from public.ml_alliance_messages m where m.sender = viewer and m.sent_at > now() - interval '1 minute') >= 12 then
      raise exception 'Espera un momento antes de enviar otro mensaje.';
    end if;
    insert into public.ml_alliance_messages(alliance,sender,body) values(alliance_id,viewer,trim(message_body));
  end if;
  return query select feed.id,p.handle,feed.body,feed.sent_at from (
    select m.* from public.ml_alliance_messages m where m.alliance = alliance_id and public.ml_alliance_reader(alliance_id,m.sender)
    order by m.id desc limit 50
  ) feed join marvelleague.players p on p.id = feed.sender and not p.blocked order by feed.id;
end;
$$;

revoke all on function public.ml_alliances(), public.ml_alliance(uuid), public.ml_alliance_action(text,jsonb),
  public.ml_alliance_chat(uuid,text) from public, anon, authenticated;
grant execute on function public.ml_alliances(), public.ml_alliance(uuid), public.ml_alliance_action(text,jsonb),
  public.ml_alliance_chat(uuid,text) to authenticated;

commit;
