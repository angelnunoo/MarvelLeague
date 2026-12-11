begin;

create table public.ml_messages (
  id bigint generated always as identity primary key,
  sender uuid not null references marvelleague.players on delete cascade,
  recipient uuid not null references marvelleague.players on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default statement_timestamp(),
  read_at timestamptz,
  check (sender <> recipient)
);
create index ml_messages_pair on public.ml_messages(sender,recipient,id desc);
create index ml_messages_inbox on public.ml_messages(recipient,id desc);
alter table public.ml_messages enable row level security;
revoke all on public.ml_messages from anon, authenticated;
grant select on public.ml_messages to authenticated;

create function marvelleague.may_chat(first_id uuid, second_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select from marvelleague.friendships f
    join marvelleague.players a on a.id = f.first_player and not a.blocked
    join marvelleague.players b on b.id = f.second_player and not b.blocked
    where f.first_player = least(first_id,second_id) and f.second_player = greatest(first_id,second_id)
      and f.accepted_at is not null
  ) and not exists (
    select from marvelleague.blocks b where (b.blocker = first_id and b.blocked_player = second_id)
      or (b.blocker = second_id and b.blocked_player = first_id)
  )
$$;

create function public.ml_can_read_message(sender_id uuid, recipient_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() in (sender_id,recipient_id) and marvelleague.may_chat(sender_id,recipient_id)
$$;
revoke all on function public.ml_can_read_message(uuid,uuid) from public, anon, authenticated;
grant execute on function public.ml_can_read_message(uuid,uuid) to authenticated;
create policy ml_message_participants on public.ml_messages for select to authenticated
  using (public.ml_can_read_message(sender,recipient));

alter publication supabase_realtime add table public.ml_messages;

create function public.ml_chat(partner text, before_id bigint default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare peer uuid;
declare result jsonb;
begin
  select id into peer from marvelleague.players where lower(handle) = lower(partner);
  if peer is null or not marvelleague.may_chat(viewer,peer) then raise exception 'Conversación no disponible.' using errcode = '42501'; end if;
  if before_id is null then
    update public.ml_messages set read_at = statement_timestamp()
    where recipient = viewer and sender = peer and read_at is null;
  end if;
  select coalesce(jsonb_agg(to_jsonb(row) order by row.id),'[]'::jsonb) into result from (
    select id, sender = viewer as own, body, sent_at, read_at from public.ml_messages
    where ((sender = viewer and recipient = peer) or (sender = peer and recipient = viewer))
      and (before_id is null or id < before_id)
    order by id desc limit 50
  ) row;
  return result;
end;
$$;

create function public.ml_message(partner text, message_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare peer uuid;
declare message_id bigint;
begin
  if message_body is null or char_length(trim(message_body)) not between 1 and 1000 then raise exception 'Escribe un mensaje de 1 a 1000 caracteres.'; end if;
  select id into peer from marvelleague.players where lower(handle) = lower(partner);
  if peer is null then raise exception 'Conversación no disponible.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(least(viewer,peer)::text || ':' || greatest(viewer,peer)::text,0));
  perform pg_advisory_xact_lock(hashtextextended('chat:' || viewer,0));
  if not marvelleague.may_chat(viewer,peer) then raise exception 'Conversación no disponible.' using errcode = '42501'; end if;
  if (select count(*) from public.ml_messages where sender = viewer and sent_at > statement_timestamp() - interval '1 minute') >= 12 then
    raise exception 'Espera un momento antes de enviar otro mensaje.';
  end if;
  insert into public.ml_messages(sender, recipient, body) values(viewer,peer,trim(message_body)) returning id into message_id;
  return message_id;
end;
$$;

create function public.ml_inbox() returns table (handle text, pending bigint)
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
begin
  return query select p.handle, count(*) from public.ml_messages m
  join marvelleague.players p on p.id = m.sender
  where m.recipient = viewer and m.read_at is null and marvelleague.may_chat(m.sender,viewer)
  group by p.handle order by count(*) desc, p.handle;
end;
$$;

revoke all on function public.ml_chat(text,bigint), public.ml_message(text,text), public.ml_inbox() from public, anon, authenticated;
grant execute on function public.ml_chat(text,bigint), public.ml_message(text,text), public.ml_inbox() to authenticated;
commit;
