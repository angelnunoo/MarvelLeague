begin;

create table marvelleague.profile_style (
  player uuid primary key references marvelleague.players on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  accent text not null default 'amber' check (accent in ('amber','rose','violet','teal')),
  avatar_image text,
  cover_image text,
  show_avatar boolean not null default true,
  show_cover boolean not null default true,
  favorite_games text[] not null default '{}' check (cardinality(favorite_games) <= 5),
  title_reward text,
  frame_reward text,
  badges text[] not null default '{}' check (cardinality(badges) <= 3),
  activity_friends boolean not null default true,
  stats_friends boolean not null default true,
  duels_friends boolean not null default false
);
alter table marvelleague.profile_style enable row level security;

create function public.ml_check_registration_invite(invite_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select char_length(invite_code) between 32 and 100 and exists (
    select from marvelleague.invites i
    where i.token_hash = encode(sha256(convert_to(left(invite_code,100),'UTF8')),'hex')
      and i.redeemed_at is null and i.expires_at > statement_timestamp()
  )
$$;

create function marvelleague.valid_profile_image(image text, max_length integer) returns boolean
language plpgsql immutable set search_path = '' as $$
declare bytes bytea;
begin
  if image is null then return true; end if;
  if char_length(image) > max_length or image !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then return false; end if;
  bytes := decode(substr(image,24),'base64');
  return substring(bytes from 1 for 3) = decode('ffd8ff','hex')
    and substring(bytes from octet_length(bytes)-1 for 2) = decode('ffd9','hex');
exception when invalid_parameter_value or invalid_text_representation then return false;
end;
$$;

create function marvelleague.profile_duels(target uuid, viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  with scores as (
    select mine.hits as hits, mine.elapsed as elapsed, theirs.hits as opposing_hits, theirs.elapsed as opposing_elapsed
    from marvelleague.rooms r
    join marvelleague.room_members me on me.room = r.id and me.player = target and me.left_at is null
    join marvelleague.room_members peer on peer.room = r.id and peer.player <> target and peer.left_at is null
    join marvelleague.players opponent on opponent.id = peer.player and not opponent.blocked
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = target having count(*) = 5) mine
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = peer.player having count(*) = 5) theirs
    where r.mode = 'duel' and r.status = 'finished' and not exists (
      select from marvelleague.blocks b where (b.blocker,b.blocked_player) in
        ((target,peer.player),(peer.player,target),(viewer,peer.player),(peer.player,viewer))
    )
  )
  select jsonb_build_object(
    'wins',count(*) filter (where (hits,-elapsed) > (opposing_hits,-opposing_elapsed)),
    'losses',count(*) filter (where (hits,-elapsed) < (opposing_hits,-opposing_elapsed)),
    'draws',count(*) filter (where (hits,elapsed) = (opposing_hits,opposing_elapsed))
  ) from scores
$$;


create or replace function public.ml_profile(target_handle text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare target uuid;
declare today date := marvelleague.madrid_day(statement_timestamp());
declare result jsonb;
begin
  select p.id into target from marvelleague.players p
  left join marvelleague.profiles v on v.player = p.id
  where not p.blocked and not exists (select from marvelleague.blocks b where (b.blocker,b.blocked_player) in ((viewer,p.id),(p.id,viewer))) and (p.id = viewer and (target_handle is null or lower(p.handle) = lower(target_handle))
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
    'displayName', coalesce(nullif(s.display_name,''),p.handle),
    'accent', coalesce(s.accent,'amber'),
    'avatarImage',case when target = viewer or coalesce(s.show_avatar,true) then s.avatar_image end,
    'coverImage',case when target = viewer or coalesce(s.show_cover,true) then s.cover_image end,
    'showAvatar',coalesce(s.show_avatar,true),'showCover',coalesce(s.show_cover,true),
    'favoriteGames',coalesce(s.favorite_games,'{}'),'titleReward',s.title_reward,'frameReward',s.frame_reward,
    'badges',coalesce(s.badges,'{}'),
    'activityFriends',coalesce(s.activity_friends,true),'statsFriends',coalesce(s.stats_friends,true),'duelsFriends',coalesce(s.duels_friends,false),
    'canSeeActivity',target = viewer or coalesce(s.activity_friends,true),
    'canSeeStats',target = viewer or coalesce(s.stats_friends,true),
    'canCompare',target <> viewer and coalesce(s.duels_friends,true),
    'duels',case when target = viewer or coalesce(s.duels_friends,false) then marvelleague.profile_duels(target,viewer) end,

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
  left join marvelleague.profile_style s on s.player = p.id
  cross join metrics m where p.id = target;
  if target <> viewer then
    if not (result->>'canSeeActivity')::boolean then result := result - array['streak','bestStreak','recent','weeklyGames','monthlyGames']; end if;
    if not (result->>'canSeeStats')::boolean then result := result - array['games','hits','byGame','monthlyPoints','rank','weeklyGames','monthlyGames']; end if;
  end if;
  return result;
end;
$$;

create or replace function public.ml_compare_friend(target_handle text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare friend uuid;
declare result jsonb;
begin
  select p.id into friend from marvelleague.players p where lower(p.handle) = lower(target_handle);
  if friend is null or not marvelleague.may_chat(viewer,friend) or exists (select from marvelleague.profile_style s where s.player = friend and not s.duels_friends) then
    raise exception 'Amistad no disponible.' using errcode = '42501';
  end if;
  with played as (
    select r.id as room, coalesce(r.completed_at,r.round_started) as ended_at,
      mine.hits as hits,theirs.hits as friend_hits,
      case when (mine.hits,-mine.elapsed) > (theirs.hits,-theirs.elapsed) then 'win'
        when (mine.hits,-mine.elapsed) < (theirs.hits,-theirs.elapsed) then 'loss' else 'draw' end as outcome
    from marvelleague.rooms r
    join marvelleague.room_members me on me.room = r.id and me.player = viewer and me.left_at is null
    join marvelleague.room_members other on other.room = r.id and other.player = friend and other.left_at is null
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = viewer having count(*) = 5) mine
    cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
      from marvelleague.room_answers where room = r.id and player = friend having count(*) = 5) theirs
    where r.mode = 'duel' and r.status = 'finished'
  )
  select jsonb_build_object('wins',count(*) filter (where outcome = 'win'),
    'losses',count(*) filter (where outcome = 'loss'),'draws',count(*) filter (where outcome = 'draw'),
    'recent',coalesce((select jsonb_agg(to_jsonb(recent) order by ended_at desc nulls last,room)
      from (select * from played order by ended_at desc nulls last,room limit 10) recent),'[]'))
  into result from played;
  return result;
end;
$$;

create or replace function public.ml_social_board(period text, periods_ago integer default 0, game_filter text default null)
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
        and (p.id = viewer or not exists (select from marvelleague.profile_style style where style.player = p.id and not style.activity_friends))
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
        and not exists (select from marvelleague.profile_style style where style.player = other.player and not style.duels_friends)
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

create function public.ml_save_profile(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare draft record;
declare unlocked_rewards text[];
declare cosmetics text[] := array['first-game','century','veteran','streak-seven'];
begin
  if jsonb_typeof(payload) is distinct from 'object' then raise exception 'Perfil no válido.'; end if;
  select * into draft from jsonb_to_record(payload) as p(
    handle text, display_name text, bio text, avatar text, cover text, accent text, avatar_image text, cover_image text,
    show_avatar boolean, show_cover boolean,
    favorite_character text, favorite_film text, favorite_series text, favorite_games text[],
    title_reward text, frame_reward text, badges text[],
    share_with_friends boolean, activity_friends boolean, stats_friends boolean, duels_friends boolean
  );
  if draft.handle is null or draft.handle !~ '^[A-Za-z0-9_]{3,24}$' then
    raise exception 'El usuario debe tener entre 3 y 24 letras, números o guiones bajos.';
  end if;
  if draft.display_name is null or char_length(trim(draft.display_name)) > 40 or draft.display_name ~ '[[:cntrl:]]' then
    raise exception 'El nombre visible admite hasta 40 caracteres.';
  end if;
  if draft.bio is null or char_length(draft.bio) > 280 then raise exception 'La biografía admite hasta 280 caracteres.'; end if;
  if draft.accent is null or draft.accent not in ('amber','rose','violet','teal') then raise exception 'Color de acento no válido.'; end if;
  if not marvelleague.valid_profile_image(draft.avatar_image,60000) or not marvelleague.valid_profile_image(draft.cover_image,160000) then
    raise exception 'La imagen de perfil no es válida o supera el tamaño permitido.';
  end if;
  if draft.activity_friends is null or draft.stats_friends is null or draft.duels_friends is null then
    raise exception 'Selecciona la visibilidad de cada sección.';
  end if;
  if draft.favorite_games is null or cardinality(draft.favorite_games) > 5 or exists (
    select from unnest(draft.favorite_games) game
    where game is null or game not in ('guesser','grid','connections','timeline','impostor','quotes','quiz','higher-lower',
      'wordle','cast','survival','speedrun','missing-hero','movie-link','endgame','who-am-i','true-false','last-standing',
      'boss-battle','draft','locations','memory','post-credits','emoji')
  ) or cardinality(draft.favorite_games) <> (select count(distinct game) from unnest(draft.favorite_games) game) then
    raise exception 'Elige hasta cinco minijuegos favoritos distintos.';
  end if;
  if draft.badges is null or cardinality(draft.badges) > 3 or cardinality(draft.badges) <>
    (select count(distinct badge) from unnest(draft.badges) badge) then raise exception 'Elige hasta tres insignias distintas.'; end if;

  perform public.ml_rewards();
  select coalesce(array_agg(reward),'{}') into unlocked_rewards from marvelleague.rewards where player = viewer;
  if exists (
    select from unnest(draft.badges || array[draft.title_reward,draft.frame_reward]) selected
    where selected is not null and (not selected = any(cosmetics) or not selected = any(unlocked_rewards))
  ) then raise exception 'Elige únicamente títulos, marcos e insignias desbloqueados.'; end if;

  begin
    update marvelleague.players set handle = draft.handle where id = viewer and handle is distinct from draft.handle;
  exception when unique_violation then
    raise exception 'Ese nombre de usuario ya está en uso.' using errcode = '23505';
  end;
  perform public.ml_update_profile(draft.avatar,draft.cover,draft.bio,draft.favorite_character,draft.favorite_film,
    draft.favorite_series,draft.share_with_friends);

  insert into marvelleague.profile_style(player,display_name,accent,avatar_image,cover_image,show_avatar,show_cover,favorite_games,
    title_reward,frame_reward,badges,activity_friends,stats_friends,duels_friends)
  values(viewer,trim(draft.display_name),draft.accent,draft.avatar_image,draft.cover_image,
    coalesce(draft.show_avatar,true),coalesce(draft.show_cover,true),draft.favorite_games,
    draft.title_reward,draft.frame_reward,draft.badges,draft.activity_friends,draft.stats_friends,draft.duels_friends)
  on conflict (player) do update set display_name = excluded.display_name, accent = excluded.accent,
    avatar_image = excluded.avatar_image, cover_image = excluded.cover_image, show_avatar = excluded.show_avatar,
    show_cover = excluded.show_cover, favorite_games = excluded.favorite_games,
    title_reward = excluded.title_reward, frame_reward = excluded.frame_reward, badges = excluded.badges,
    activity_friends = excluded.activity_friends, stats_friends = excluded.stats_friends, duels_friends = excluded.duels_friends;
  return public.ml_profile();
exception when foreign_key_violation then
  raise exception 'Uno de los favoritos ya no está disponible.';
end;
$$;

revoke all on function public.ml_check_registration_invite(text), public.ml_save_profile(jsonb) from public, anon, authenticated;
grant execute on function public.ml_check_registration_invite(text) to anon, authenticated;
grant execute on function public.ml_save_profile(jsonb) to authenticated;

create or replace function marvelleague.quiz_snapshot(attempt marvelleague.quiz_attempts, challenge jsonb)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('index',attempt.question_index,'total',10)
    || case when attempt.completed_at is not null then jsonb_build_object('score',attempt.points)
      else jsonb_build_object('prompt',challenge->attempt.question_index->'prompt',
        'options',challenge->attempt.question_index->'options') end
$$;

commit;
