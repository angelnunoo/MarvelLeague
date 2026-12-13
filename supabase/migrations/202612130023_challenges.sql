begin;
create or replace function marvelleague.room_snapshot(room_id uuid, player_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'code', r.code, 'mode', r.mode, 'capacity', r.capacity,
    'async', r.asynchronous, 'status', r.status, 'round', r.round, 'deadline', r.deadline, 'host', r.host = player_id,
    'active', me.active, 'ready', me.ready, 'rematch', r.rematch,
    'answered', exists(select from marvelleague.room_answers a where a.room = r.id and a.player = player_id and a.round = r.round),
    'members', (select jsonb_agg(jsonb_build_object('handle', p.handle, 'you', m.player = player_id,
      'ready', m.ready, 'active', m.active, 'left', m.left_at is not null,
      'team', case when r.mode = 'teams' then m.position % 2 + 1 end,
      'attempts', (select count(*) from marvelleague.room_answers a where a.room=r.id and a.player=m.player), 'hits', case when r.asynchronous and r.status <> 'finished' then null else (select count(*) from marvelleague.room_answers a where a.room = r.id and a.player = m.player and a.correct) end,
      'elapsed', (select coalesce(sum(a.elapsed_ms),0) from marvelleague.room_answers a where a.room = r.id and a.player = m.player)
    ) order by m.position)
      from marvelleague.room_members m join marvelleague.players p on m.player = p.id where m.room = r.id))
    || case when r.status = 'playing' and me.active then (r.questions -> r.round) - 'answer' else '{}'::jsonb end
  from marvelleague.rooms r join marvelleague.room_members me on me.room = r.id
    and me.player = player_id and me.left_at is null where r.id = room_id
$$;


create table marvelleague.challenges (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references marvelleague.players on delete cascade,
 recipient uuid not null references marvelleague.players on delete cascade,
 asynchronous boolean not null,
 expires timestamptz not null default (now()+interval '24 hours'),
 declined boolean not null default false,
 room uuid unique references marvelleague.rooms on delete cascade,
 check(sender<>recipient)
);
alter table marvelleague.challenges enable row level security;
revoke all on marvelleague.challenges from public, anon, authenticated;
create index challenges_sender on marvelleague.challenges(sender,expires);
create index challenges_recipient on marvelleague.challenges(recipient,expires);

create function public.ml_challenge(target_handle text, is_async boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid := marvelleague.require_player();
declare rival uuid;
declare existing uuid;
begin
 select p.id into rival from marvelleague.players p join public.ml_friends() f on f.handle=p.handle
 where f.state='friend' and p.handle=target_handle;
 if rival is null then raise exception 'Amistad no disponible.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(least(me,rival)::text||greatest(me,rival)::text,0));
 select id into existing from marvelleague.challenges
 where sender=me and recipient=rival and asynchronous=is_async and room is null and not declined and expires>now();
 if existing is null then
   insert into marvelleague.challenges(sender,recipient,asynchronous) values(me,rival,is_async) returning id into existing;
 end if;
 return existing;
end;
$$;

create function public.ml_challenges() returns table(id uuid, rival text, incoming boolean, asynchronous boolean, expires timestamptz, room uuid, status text)
language sql stable security definer set search_path='' as $$
 with u as (select marvelleague.require_player() me)
 select c.id,p.handle,c.recipient=u.me,c.asynchronous,c.expires,c.room,coalesce(r.status,'pending')
 from u join marvelleague.challenges c on u.me in(c.sender,c.recipient)
 join marvelleague.players p on p.id=case when c.sender=u.me then c.recipient else c.sender end
 join public.ml_friends() f on f.handle=p.handle and f.state='friend'
 left join marvelleague.rooms r on r.id=c.room
 where not c.declined and ((c.room is null and c.expires>now()) or exists(
 select from marvelleague.room_members m where m.room=c.room and m.player=u.me and m.left_at is null))
 order by (r.status='finished') asc nulls first,c.expires desc
$$;

create function public.ml_reply_challenge(invitation uuid, participate boolean) returns uuid
language plpgsql security definer set search_path='' as $$
declare me uuid := marvelleague.require_player();
declare c marvelleague.challenges;
declare created jsonb;
begin
 select * into c from marvelleague.challenges where id=invitation and me in(sender, recipient) for update;
 if not found or c.declined or participate is null or not exists(select from public.ml_challenges() x where x.id=c.id)
 then raise exception 'Desafio no disponible.'; end if;
 if c.room is not null then return c.room; end if;
 if not participate then
   update marvelleague.challenges set declined=true where id=c.id;
   return null;
 end if;
 if me<>c.recipient then raise exception 'Solo puede aceptar el destinatario.'; end if;
 created:=public.ml_create_room('duel',2::smallint,c.asynchronous);
 c.room:=(created->>'id')::uuid;
 insert into marvelleague.room_members(room,player,position) values(c.room,c.sender,1);
 update marvelleague.challenges set room=c.room where id=c.id;
 if c.asynchronous then
   update marvelleague.rooms set status='playing',round_started=statement_timestamp(),
     deadline=statement_timestamp()+marvelleague.room_interval(true) where id=c.room;
 end if;
 return c.room;
end;
$$;
revoke all on function public.ml_challenge(text,boolean),public.ml_challenges(),public.ml_reply_challenge(uuid,boolean) from public,anon;
grant execute on function public.ml_challenge(text,boolean),public.ml_challenges(),public.ml_reply_challenge(uuid,boolean) to authenticated;

-- Let the server decide whether to show the administration controls.
create function public.ml_admin_access() returns boolean
language plpgsql stable security definer set search_path='' as $$
begin
 perform marvelleague.require_admin();
 return true;
exception when insufficient_privilege then return false;
end;
$$;
revoke all on function public.ml_admin_access() from public,anon;
grant execute on function public.ml_admin_access() to authenticated;

-- Keep a directed rematch private even if its room code is shared.
create function marvelleague.reserve_rematch() returns trigger
language plpgsql set search_path='' as $$
begin
 insert into marvelleague.challenges(sender,recipient,asynchronous,room)
 select c.sender,c.recipient,c.asynchronous,new.rematch
 from marvelleague.challenges c where c.room=new.id;
 return new;
end;
$$;
create trigger challenge_rematch after update of rematch on marvelleague.rooms
 for each row when (old.rematch is null and new.rematch is not null)
 execute function marvelleague.reserve_rematch();

create function marvelleague.check_duel_member() returns trigger
language plpgsql set search_path='' as $$
begin
 if exists(select from marvelleague.challenges c where c.room=new.room and
   (new.player not in(c.sender,c.recipient) or not exists(
     select from marvelleague.friendships f where f.first_player=least(c.sender,c.recipient)
     and f.second_player=greatest(c.sender,c.recipient) and f.accepted_at is not null)))
 then raise exception 'Sala privada.'; end if;
 return new;
end;
$$;
create trigger reserved_duel before insert on marvelleague.room_members
 for each row execute function marvelleague.check_duel_member();

create function marvelleague.finish_duel() returns trigger
language plpgsql set search_path='' as $$
begin
 if exists(select from marvelleague.challenges c where c.room=old.room) then
   update marvelleague.rooms set status='finished',deadline=null where id=old.room and status<>'finished';
 end if;
 return null;
end;
$$;
create trigger leave_duel after update of left_at on marvelleague.room_members
 for each row when (new.left_at is not null) execute function marvelleague.finish_duel();
create trigger withdraw_duel after delete on marvelleague.room_members
 for each row execute function marvelleague.finish_duel();
commit;
