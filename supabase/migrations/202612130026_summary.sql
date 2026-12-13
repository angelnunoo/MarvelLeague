begin;

create or replace function public.ml_player_summary() returns jsonb
language sql stable security definer set search_path = '' as $$
  with dates as (
    select marvelleague.madrid_day(statement_timestamp()) as today
  ),
  results as (
    select q.points, q.day, true as quiz from marvelleague.quiz_attempts q
    where q.player = auth.uid() and q.completed_at is not null
    union all
    select a.points, a.day, false from marvelleague.mode_attempts a
    where a.player = auth.uid() and a.finished_at is not null
    union all
    select g.points, g.day, false from marvelleague.guesser_attempts g
    where g.player = auth.uid() and g.completed_at is not null
  )
  select jsonb_build_object(
    'handle', p.handle,
    'points', coalesce((select sum(points) from results
      where day >= date_trunc('month', dates.today::timestamp)::date and day <= dates.today), 0),
    'completedToday', exists (select from results where quiz and day = dates.today),
    'friends', (select count(*) from marvelleague.friendships f
      join marvelleague.players u on u.id = case when f.first_player = p.id then f.second_player else f.first_player end
      where p.id in (f.first_player, f.second_player) and f.accepted_at is not null and not u.blocked)
  )
  from marvelleague.players p cross join dates where p.id = auth.uid() and not p.blocked
$$;

revoke all on function public.ml_player_summary() from public, anon, authenticated;
grant execute on function public.ml_player_summary() to authenticated;
commit;
