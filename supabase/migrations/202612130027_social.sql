begin;

-- Keep one profile per admitted player, including players admitted before profiles existed.
create function marvelleague.initialize_profile() returns trigger
language plpgsql set search_path='' as $$
begin
  insert into marvelleague.profiles(player) values(new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger profile_on_join after insert on marvelleague.players
for each row execute function marvelleague.initialize_profile();
insert into marvelleague.profiles(player) select id from marvelleague.players on conflict do nothing;

create function public.ml_save_profile(new_handle text, avatar text, cover text, bio text,
 favorite_character text, favorite_film text, favorite_series text, share_with_friends boolean)
returns void language plpgsql security definer set search_path='' as $$
declare me uuid := marvelleague.require_player();
begin
  if new_handle is null or new_handle !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'Nombre de usuario: utiliza de 3 a 24 letras, números o guiones bajos.';
  end if;
  if char_length(bio)>280 then raise exception 'Biografía: máximo 280 caracteres.'; end if;
  update marvelleague.players set handle=new_handle where id=me;
  perform public.ml_update_profile(avatar,cover,bio,favorite_character,favorite_film,favorite_series,share_with_friends);
exception when unique_violation then raise exception 'Nombre de usuario: ya está ocupado.';
end;
$$;

-- Only the single shared competitive snapshot per day/game contributes.
create function public.ml_circle(month_offset integer default 0, filter_game text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=marvelleague.require_player();
declare today date:=marvelleague.madrid_day(statement_timestamp());
declare first_day date;
begin
 if month_offset not in (0,1) or month_offset is null then raise exception 'Mes no disponible.'; end if;
 first_day:=date_trunc('month',today::timestamp)-make_interval(months=>month_offset);
 return (
 with members as (
   select me as id union all
   select case when first_player=me then second_player else first_player end
   from marvelleague.friendships where me in(first_player,second_player) and accepted_at is not null
 ), scores as (
   select player,day,'quiz' as game,points,hits from marvelleague.quiz_attempts where completed_at is not null
   union all select player,day,game,points,hits from marvelleague.mode_attempts where finished_at is not null
   union all select player,day,'guesser',points,1 from marvelleague.guesser_attempts where completed_at is not null
 ), totals as (
   select p.id,p.handle,(p.id=me or v.share_with_friends) as visible,v.avatar,
     coalesce(sum(s.points) filter(where s.day>=first_day and s.day<first_day+interval '1 month'
       and (filter_game is null or filter_game=s.game)),0) pts,
     1+floor(sqrt(coalesce(sum(50+10*s.hits),0)::numeric/150)) as lvl
   from members m join marvelleague.players p on m.id=p.id and not p.blocked
   join marvelleague.profiles v on v.player=p.id
   left join scores s on s.player=m.id and s.day<=today
   group by p.id,v.avatar,v.share_with_friends
 ), standings as (
   select *,rank() over(order by pts desc) as pos from totals
 )
 select coalesce(jsonb_agg(jsonb_build_object('handle',t.handle,'you',t.id=me,'points',pts,'position',pos,
   'gap',(select min(h.pts)-t.pts from standings h where h.pts>t.pts),
   'avatar',case when visible then avatar end,'level',case when visible then lvl end,
   'latest',case when visible then (select jsonb_build_object('game',s.game,'day',s.day,'points',s.points,
     'record',not exists(select from scores o where o.player=t.id and o.game=s.game and o.day<s.day and o.points>=s.points),
     'first',not exists(select from scores o where o.player=t.id and o.day<s.day))
     from scores s where s.player=t.id and s.day<=today order by s.day desc,s.game limit 1) end)
   order by pos,t.handle),'[]'::jsonb) from standings t);
end;
$$;

alter table marvelleague.challenges add column game text not null default 'endgame',
 add column difficulty int not null default 1;

create function public.ml_invite_duel(target_handle text,is_async boolean,game_id text,level_id integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare me uuid:=marvelleague.require_player();
declare rival uuid;
declare existing uuid;
begin
 if game_id is null or level_id is null or not (
    game_id='quiz' and level_id between 0 and 3 or
    game_id in ('endgame','emoji','cast','locations') and level_id=1
 ) then raise exception 'Modalidad no disponible.'; end if;
 select p.id into rival from marvelleague.players p join public.ml_friends() f on f.handle=p.handle
 where f.state='friend' and p.handle=target_handle;
 if rival is null then raise exception 'Amistad no disponible.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(least(me,rival)::text||':'||greatest(me,rival)::text,0));
 if not exists(select from public.ml_friends() f where f.handle=target_handle and f.state='friend') then
   raise exception 'Amistad no disponible.';
 end if;
 select id into existing from marvelleague.challenges
 where sender=me and recipient=rival and asynchronous=is_async and game=game_id and difficulty=level_id
 and room is null and not declined and expires>now();
 if existing is null then
   insert into marvelleague.challenges(sender,recipient,asynchronous,game,difficulty)
   values(me,rival,is_async,game_id,level_id) returning id into existing;
 end if;
 return existing;
end;
$$;
create or replace function public.ml_challenge(target_handle text,is_async boolean) returns uuid
language sql security definer set search_path='' as $$
 select public.ml_invite_duel(target_handle,is_async,'endgame',1)
$$;

create function marvelleague.configure_duel() returns trigger
language plpgsql set search_path='' as $$
declare pack jsonb;
declare seed text:=new.room::text;
begin
 if new.room is null or new.game='endgame' then return new; end if;
 if new.game='quiz' then
   select jsonb_agg(jsonb_build_object('prompt',item->>'prompt','answer',item->>'answer',
    'options',(select jsonb_agg(opt order by md5(seed||opt)) from jsonb_array_elements_text(
       (item->'distractors')||jsonb_build_array(item->>'answer')) opt))) into pack
   from (select item from marvelleague.story_bank where (item->>'tier')::int=new.difficulty
       order by md5(seed||id) limit 5) items;
 else
   select marvelleague.generate_mode(new.game,marvelleague.madrid_day(now()),hashtext(seed)) into pack;
 end if;
 if not marvelleague.valid_mode(pack,5) then raise exception 'Faltan cinco preguntas válidas.'; end if;
 update marvelleague.rooms set questions=pack where id=new.room and status='waiting';
 return new;
end;
$$;
create trigger set_duel_pack after insert or update of room on marvelleague.challenges
for each row execute function marvelleague.configure_duel();

create or replace function marvelleague.reserve_rematch() returns trigger
language plpgsql set search_path='' as $$
begin
 insert into marvelleague.challenges(sender,recipient,asynchronous,room,game,difficulty)
 select c.sender,c.recipient,c.asynchronous,new.rematch,c.game,c.difficulty
 from marvelleague.challenges c where c.room=new.id;
 return new;
end;
$$;

create function marvelleague.cancel_pending() returns trigger language plpgsql set search_path='' as $$
begin
 update marvelleague.challenges set declined=true where room is null and not declined
   and least(sender,recipient)=old.first_player and greatest(sender,recipient)=old.second_player;
 return old;
end;
$$;
create trigger cancel_on_remove after delete on marvelleague.friendships
for each row execute function marvelleague.cancel_pending();

create function public.ml_duel_feed() returns jsonb language sql stable security definer set search_path='' as $$
 with mine as (select marvelleague.require_player() me),
 visible as (
   select x.*,c.game,c.difficulty,r.deadline,r.created_at,r.rematch,r.round,r.host,m.ready,
     case when x.status='finished' then marvelleague.room_snapshot(x.room,u.me)->'members' end as scores,
     (r.host=u.me) as owner,
     case when r.status='playing' then not exists(select from marvelleague.room_answers a
       where a.room=x.room and a.player=u.me and a.round=r.round) end as turn
   from mine u cross join public.ml_challenges() x join marvelleague.challenges c on c.id=x.id
   left join marvelleague.rooms r on r.id=x.room
   left join marvelleague.room_members m on m.room=x.room and m.player=u.me
 )
 select coalesce(jsonb_agg(to_jsonb(v)-'host' order by v.expires desc),'[]'::jsonb) from visible v
$$;
revoke all on function public.ml_save_profile(text,text,text,text,text,text,text,boolean),
 public.ml_circle(integer,text),public.ml_invite_duel(text,boolean,text,integer),public.ml_duel_feed() from public,anon;
grant execute on function public.ml_save_profile(text,text,text,text,text,text,text,boolean),
 public.ml_circle(integer,text),public.ml_invite_duel(text,boolean,text,integer),public.ml_duel_feed() to authenticated;
commit;
