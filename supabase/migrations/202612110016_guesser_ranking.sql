begin;

create or replace function public.ml_daily_available() returns table(game text, completed boolean)
language plpgsql stable security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
begin
  return query
    select c.game, a.finished_at is not null
    from marvelleague.mode_challenges c left join marvelleague.mode_attempts a
      on a.game = c.game and a.day = c.day and a.player = player_id
    where c.day = today
    union all
    select 'guesser', a.completed_at is not null
    from marvelleague.guesser_days c left join marvelleague.guesser_attempts a on a.day = c.day and a.player = player_id
    where c.day = today order by 1;
end;
$$;

create or replace function public.ml_ranking() returns table (handle text, points bigint)
language plpgsql stable security definer set search_path = '' as $$
declare today date := marvelleague.madrid_day(statement_timestamp());
declare month_start date := date_trunc('month', today::timestamp)::date;
begin
  perform marvelleague.require_player();
  return query
  with scores as (
    select player, day, q.points from marvelleague.quiz_attempts q where completed_at is not null
    union all
    select player, day, a.points from marvelleague.mode_attempts a where finished_at is not null
    union all
    select player, day, g.points from marvelleague.guesser_attempts g where completed_at is not null
  )
  select p.handle, sum(q.points) from scores q
  join marvelleague.players p on p.id = q.player and not p.blocked
  where q.day >= month_start and q.day < month_start + interval '1 month'
  group by p.handle order by sum(q.points) desc, p.handle limit 100;
end;
$$;

create or replace function public.ml_friends_ranking() returns table (handle text, points bigint)
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare month_start date := date_trunc('month', marvelleague.madrid_day(statement_timestamp())::timestamp)::date;
begin
  return query
  with allowed as (
    select viewer as id
    union all
    select case when f.first_player = viewer then f.second_player else f.first_player end
    from marvelleague.friendships f where viewer in (f.first_player, f.second_player) and f.accepted_at is not null
  ), scores as (
    select player, day, q.points from marvelleague.quiz_attempts q where completed_at is not null
    union all
    select player, day, a.points from marvelleague.mode_attempts a where finished_at is not null
    union all
    select player, day, g.points from marvelleague.guesser_attempts g where completed_at is not null
  )
  select p.handle, coalesce(sum(q.points),0)
  from allowed a join marvelleague.players p on p.id = a.id and not p.blocked
  left join scores q on q.player = p.id and q.day >= month_start and q.day < month_start + interval '1 month'
  group by p.handle order by coalesce(sum(q.points),0) desc, p.handle;
end;
$$;


commit;
