begin;

create table marvelleague.profiles (
  player uuid primary key references marvelleague.players on delete cascade,
  avatar text not null default 'star' check (avatar in ('star', 'shield', 'moon', 'bolt')),
  cover text not null default 'ember' check (cover in ('ember', 'cosmic', 'midnight')),
  bio text not null default '' check (char_length(bio) <= 280),
  favorite_character text references marvelleague.characters(slug),
  favorite_film text references marvelleague.films(title),
  favorite_series text references marvelleague.series(title),
  share_with_friends boolean not null default false
);
alter table marvelleague.profiles enable row level security;

create function public.ml_update_profile(avatar text, cover text, bio text, favorite_character text, favorite_film text, favorite_series text, share_with_friends boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
begin
  if avatar is null or avatar not in ('star','shield','moon','bolt') or cover is null or cover not in ('ember','cosmic','midnight')
     or bio is null or char_length(bio) > 280 or share_with_friends is null then
    raise exception 'Los datos del perfil no son válidos.';
  end if;
  insert into marvelleague.profiles as p
    values (player_id, avatar, cover, trim(bio), favorite_character, favorite_film, favorite_series, share_with_friends)
  on conflict (player) do update set
    avatar = excluded.avatar, cover = excluded.cover, bio = excluded.bio,
    favorite_character = excluded.favorite_character, favorite_film = excluded.favorite_film,
    favorite_series = excluded.favorite_series, share_with_friends = excluded.share_with_friends;
end;
$$;

create function public.ml_profile(target_handle text default null)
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
    select day, points, hits, row_number() over (order by day) as rn
    from marvelleague.quiz_attempts where player = target and completed_at is not null
  ), streaks as (
    select count(*) as days, max(day) as last_day from played group by day - rn::integer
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
    'games', m.games, 'hits', m.hits, 'xp', m.xp, 'weeklyGames', m.weekly_games, 'monthlyGames', m.monthly_games,
    'monthlyPoints', m.monthly_points,
    'streak', coalesce((select days from streaks where last_day >= today - 1 order by last_day desc limit 1),0),
    'bestStreak', coalesce((select max(days) from streaks),0),
    'recent', coalesce((select jsonb_agg(to_jsonb(recent) order by recent.day desc)
      from (select day, points, hits from played order by day desc limit 5) recent),'[]'::jsonb)
  ) into result
  from marvelleague.players p left join marvelleague.profiles v on v.player = p.id
  cross join metrics m where p.id = target;
  return result;
end;
$$;

create function public.ml_friends_ranking() returns table (handle text, points bigint)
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
  )
  select p.handle, coalesce(sum(q.points),0)
  from allowed a join marvelleague.players p on p.id = a.id and not p.blocked
  left join marvelleague.quiz_attempts q on q.player = p.id and q.completed_at is not null
    and q.day >= month_start and q.day < month_start + interval '1 month'
  group by p.handle order by coalesce(sum(q.points),0) desc, p.handle;
end;
$$;

revoke all on function public.ml_update_profile(text,text,text,text,text,text,boolean),
  public.ml_profile(text), public.ml_friends_ranking() from public, anon, authenticated;
grant execute on function public.ml_update_profile(text,text,text,text,text,text,boolean),
  public.ml_profile(text), public.ml_friends_ranking() to authenticated;
commit;
