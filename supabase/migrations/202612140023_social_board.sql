begin;

alter table marvelleague.rooms add column completed_at timestamptz;

create function marvelleague.stamp_room_completion() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status <> 'finished' and new.status = 'finished' then
    new.completed_at := statement_timestamp();
  end if;
  return new;
end;
$$;

create trigger ml_stamp_room_completion before update of status on marvelleague.rooms
for each row execute function marvelleague.stamp_room_completion();

create view marvelleague.confirmed_social_scores as
  select player, day, points, hits, 'quiz'::text as game, null::integer as guesses
  from marvelleague.quiz_attempts where completed_at is not null
  union all
  select player, day, points, hits, game, null::integer
  from marvelleague.mode_attempts where finished_at is not null
  union all
  select player, day, points, 1, 'guesser', cardinality(guesses)
  from marvelleague.guesser_attempts where completed_at is not null;

create function marvelleague.social_players(viewer uuid)
returns table(id uuid, handle text, avatar text)
language sql stable set search_path = '' as $$
  select p.id, p.handle, coalesce(v.avatar,'star')
  from marvelleague.players p left join marvelleague.profiles v on v.player = p.id
  where not p.blocked and (p.id = viewer or (
    v.share_with_friends and exists (
      select 1 from marvelleague.friendships f
      where f.first_player = least(viewer,p.id) and f.second_player = greatest(viewer,p.id)
        and f.accepted_at is not null
    ) and not exists (
      select 1 from marvelleague.blocks b where (b.blocker,b.blocked_player) in ((viewer,p.id),(p.id,viewer))
    )
  ))
$$;

create function marvelleague.madrid_week_start(moment timestamptz) returns date
language sql stable set search_path = '' as $$
  select date_trunc('week', moment at time zone 'Europe/Madrid')::date
$$;

create function public.ml_social_board(period text, periods_ago integer default 0, game_filter text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare start_day date;
declare end_day date;
declare board jsonb;
declare highlights jsonb := '[]';
declare pending jsonb := '[]';
declare rivalry jsonb;
begin
  if periods_ago is null or periods_ago not between 0 and 104 then raise exception 'Período inválido.'; end if;
  if period = 'week' then
    start_day := marvelleague.madrid_week_start(statement_timestamp()) - periods_ago * 7;
    end_day := start_day + 7;
  elsif period = 'month' and periods_ago <= 1 then
    start_day := (date_trunc('month', today::timestamp) - periods_ago * interval '1 month')::date;
    end_day := (start_day + interval '1 month')::date;
  else
    raise exception 'Período inválido.';
  end if;

  with totals as (
    select p.id, p.handle, p.avatar, coalesce(sum(s.points),0) as points
    from marvelleague.social_players(viewer) p
    left join marvelleague.confirmed_social_scores s on s.player = p.id
      and s.day >= start_day and s.day < end_day and (game_filter is null or s.game = game_filter)
    group by p.id,p.handle,p.avatar
    having period = 'month' or count(s.player) > 0
  ), gaps as (
    select points,lag(points) over (order by points desc) - points as gap
    from (select distinct points from totals) scores
  ), placed as (
    select t.*, rank() over (order by t.points desc) as position,gap
    from totals t join gaps g using(points)
  )
  select coalesce(jsonb_agg(jsonb_build_object('handle',handle,'avatar',avatar,'points',points,
    'position',position,'gap',gap,'you',id = viewer,'level',case when period = 'month' then (
      select floor(sqrt(coalesce(sum(50 + 10 * s.hits),0)::numeric / 150))::integer + 1
      from marvelleague.confirmed_social_scores s where s.player = ordered.id
    ) end) order by position,handle),'[]')
    into board from (select * from placed order by position,handle
      limit case when period = 'week' then 3 end) ordered;

  if period = 'week' then
    select coalesce(jsonb_agg(to_jsonb(h) order by h.day desc, h.handle, h.game),'[]') into highlights
    from (
      select p.handle, s.game,s.day from marvelleague.social_players(viewer) p
      join marvelleague.confirmed_social_scores s on s.player = p.id
      where s.day >= start_day and s.day < end_day
        and ((s.game = 'quiz' and s.hits = 10) or (s.game = 'guesser' and s.guesses = 1))
      order by s.day desc,p.handle,s.game limit 3
    ) h;

    with duels as (
      select r.id, r.completed_at, p.handle, mine.hits as my_hits, theirs.hits as their_hits,
        mine.elapsed as my_time, theirs.elapsed as their_time
      from marvelleague.rooms r
      join marvelleague.room_members me on me.room = r.id and me.player = viewer and me.left_at is null
      join marvelleague.room_members other on other.room = r.id and other.player <> viewer and other.left_at is null
      join marvelleague.social_players(viewer) p on p.id = other.player
      cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
        from marvelleague.room_answers where room = r.id and player = viewer having count(*) = 5) mine
      cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
        from marvelleague.room_answers where room = r.id and player = other.player having count(*) = 5) theirs
      where r.mode = 'duel' and r.status = 'finished'
        and r.completed_at >= start_day::timestamp at time zone 'Europe/Madrid'
        and r.completed_at < end_day::timestamp at time zone 'Europe/Madrid'
    ), grouped as (
      select handle, count(*) as games, max(completed_at) as latest,
        count(*) filter (where (my_hits,-my_time) > (their_hits,-their_time)) as wins,
        count(*) filter (where (my_hits,-my_time) < (their_hits,-their_time)) as losses,
        count(*) filter (where (my_hits,my_time) = (their_hits,their_time)) as draws,
        (array_agg(id order by completed_at desc,id))[1] as room
      from duels group by handle order by games desc, latest desc, handle limit 1
    )
    select to_jsonb(g) into rivalry from grouped g;

    if periods_ago = 0 then
      select coalesce(jsonb_agg(to_jsonb(p) order by p.deadline),'[]') into pending from (
        select r.id as room, r.mode, r.deadline
        from marvelleague.room_members m join marvelleague.rooms r on r.id = m.room
        where m.player = viewer and m.active and m.left_at is null and r.status = 'playing'
          and r.deadline > statement_timestamp()
          and not exists (
            select 1 from marvelleague.room_answers a
            where a.room = r.id and a.player = viewer and a.round = r.round
          )
        order by r.deadline limit 10
      ) p;
    end if;
  end if;
  return jsonb_build_object('start',start_day,'end',end_day-1,'closed',end_day <= today,
    'board',board,'highlights',highlights,'rivalry',rivalry,'pending',pending);
end;
$$;

revoke all on function public.ml_social_board(text,integer,text) from public, anon, authenticated;
grant execute on function public.ml_social_board(text,integer,text) to authenticated;

commit;

