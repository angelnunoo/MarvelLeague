begin;

create or replace function public.ml_profile(target_handle text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare target uuid;
declare today date := marvelleague.madrid_day(statement_timestamp());
declare result jsonb;
begin
  select p.id into target from marvelleague.players p
  left join marvelleague.profiles v on v.player = p.id
  where not p.blocked and (p.id = viewer and (target_handle is null or lower(p.handle) = lower(target_handle))
    or lower(p.handle) = lower(target_handle) and v.share_with_friends and exists (
      select 1 from marvelleague.friendships f where f.first_player = least(viewer, p.id)
        and f.second_player = greatest(viewer, p.id) and f.accepted_at is not null
    ));
  if target is null then raise exception 'Perfil no disponible.' using errcode = '42501'; end if;

  with played as (
    select day, points, hits, 'quiz'::text as game, 10 as total
    from marvelleague.quiz_attempts where player = target and completed_at is not null
    union all
    select a.day, a.points, a.hits, a.game, mode.rounds
    from marvelleague.mode_attempts a join marvelleague.daily_modes mode on mode.game = a.game
    where a.player = target and a.finished_at is not null
    union all
    select g.day, g.points, 1, 'guesser', cardinality(g.guesses)
    from marvelleague.guesser_attempts g where g.player = target and g.completed_at is not null
  ), calendar as (
    select day, row_number() over (order by day) as rn from (select distinct day from played) dates
  ), streaks as (
    select count(*) as days, max(day) as last_day from calendar group by day - rn::integer
  ), by_game as (
    select game, count(*) as games, sum(hits) as hits, sum(total) as total, max(points) as best
    from played group by game
  ), metrics as (
    select count(*) as games, coalesce(sum(hits), 0) as hits,
      coalesce(sum(50 + hits * 10), 0) as xp,
      count(*) filter (where day >= today - extract(isodow from today)::int + 1) as weekly_games,
      count(*) filter (where day >= date_trunc('month', today::timestamp)::date) as monthly_games,
      coalesce(sum(points) filter (where day >= date_trunc('month', today::timestamp)::date), 0) as monthly_points
    from played
  )
  select jsonb_build_object(
    'handle', p.handle, 'own', target = viewer, 'avatar', coalesce(v.avatar,'star'), 'cover', coalesce(v.cover,'ember'),
    'bio', coalesce(v.bio,''), 'favoriteCharacter', v.favorite_character, 'favoriteFilm', v.favorite_film,
    'favoriteSeries', v.favorite_series, 'shareWithFriends', coalesce(v.share_with_friends,false),
    'games', m.games, 'hits', m.hits, 'xp', m.xp,
    'level', floor(sqrt(m.xp::numeric / 150))::integer + 1,
    'rank', case when m.monthly_points >= 20000 then 'Eterno'
      when m.monthly_points >= 12000 then 'Celestial' when m.monthly_points >= 8000 then 'Titán'
      when m.monthly_points >= 5000 then 'Hechicero' when m.monthly_points >= 3000 then 'Vengador'
      when m.monthly_points >= 1600 then 'Guardián' when m.monthly_points >= 500 then 'Agente' else 'Recluta' end,
    'byGame', coalesce((select jsonb_agg(to_jsonb(g) order by g.games desc, g.game) from by_game g),'[]'::jsonb), 'weeklyGames', m.weekly_games, 'monthlyGames', m.monthly_games,
    'monthlyPoints', m.monthly_points,
    'streak', coalesce((select days from streaks where last_day >= today - 1 order by last_day desc limit 1),0),
    'bestStreak', coalesce((select max(days) from streaks),0),
    'recent', coalesce((select jsonb_agg(to_jsonb(recent) order by recent.day desc)
      from (select day, points, hits, game from played order by day desc, game limit 5) recent),'[]'::jsonb)
  ) into result
  from marvelleague.players p left join marvelleague.profiles v on v.player = p.id
  cross join metrics m where p.id = target;
  return result;
end;
$$;


commit;
