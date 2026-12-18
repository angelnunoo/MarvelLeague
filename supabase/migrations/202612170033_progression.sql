begin;

-- Hitos, misiones rotativas, estado de los diarios y portadas coleccionables. Todo se calcula con resultados confirmados.
alter table marvelleague.profile_style add column if not exists banner text;

create function marvelleague.finished_dailies(viewer uuid) returns table(game text, day date, hits int, total int, hints int)
language sql stable set search_path = '' as $$
  select 'quiz', q.day, q.hits, 10, 0 from marvelleague.quiz_attempts q where q.player = viewer and q.completed_at is not null
  union all
  select a.game, a.day, a.hits::int, m.rounds::int, 0 from marvelleague.mode_attempts a
    join marvelleague.daily_modes m on m.game = a.game where a.player = viewer and a.finished_at is not null
  union all
  select 'guesser', g.day, 1, 1, g.hints::int from marvelleague.guesser_attempts g where g.player = viewer and g.completed_at is not null
$$;

create function marvelleague.friend_duels(viewer uuid) returns table(friend uuid, handle text, finished timestamptz, outcome int)
language sql stable set search_path = '' as $$
  select p.id, p.handle, coalesce(r.completed_at, r.round_started),
    case when (mine.hits, -mine.elapsed) > (theirs.hits, -theirs.elapsed) then 1
      when (mine.hits, -mine.elapsed) < (theirs.hits, -theirs.elapsed) then -1 else 0 end
  from marvelleague.rooms r
  join marvelleague.room_members me on me.room = r.id and me.player = viewer and me.left_at is null
  join marvelleague.room_members other on other.room = r.id and other.player <> viewer and other.left_at is null
  join marvelleague.players p on p.id = other.player and not p.blocked
  cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
    from marvelleague.room_answers where room = r.id and player = viewer having count(*) = 5) mine
  cross join lateral (select count(*) filter (where correct) as hits, sum(elapsed_ms) as elapsed
    from marvelleague.room_answers where room = r.id and player = other.player having count(*) = 5) theirs
  where r.mode = 'duel' and r.status = 'finished' and marvelleague.may_chat(viewer, p.id)
$$;

-- Concede una sola vez: la clave primaria de rewards impide duplicados en recargas y reintentos.
create or replace function public.ml_rewards() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare week date := today - extract(isodow from today)::int + 1;
declare profile jsonb := public.ml_profile();
declare missions jsonb;
declare milestones jsonb;
declare fresh jsonb;
declare daily_count int;
declare weekly_count int;
declare mission_total int;
begin
  select count(*) filter (where f.day = today), count(*) filter (where f.day between week and today)
    into daily_count, weekly_count from marvelleague.finished_dailies(viewer) f;

  with available as (
    select c.game from marvelleague.mode_challenges c where c.day = today
    union all select 'quiz' from marvelleague.daily d where d.day = today
    union all select 'guesser' from marvelleague.guesser_days g where g.day = today
  ), done as (select * from marvelleague.finished_dailies(viewer) f where f.day between week and today),
  rotating as (
    select * from (values
      ('d-three', null, 'Completa tres diarios distintos', 3, (select count(*) from done where day = today)),
      ('d-emoji', 'emoji', 'Acierta 3 rondas en el Emoji de hoy', 3, (select coalesce(max(hits),0) from done where day = today and game = 'emoji')),
      ('d-quiz', 'quiz', 'Acierta 6 preguntas en el Quiz de hoy', 6, (select coalesce(max(hits),0) from done where day = today and game = 'quiz')),
      ('d-guesser', 'guesser', 'Resuelve el Guesser de hoy sin pistas', 1, (select count(*) from done where day = today and game = 'guesser' and hints = 0))
    ) m(id, needs, title, goal, progress)
    where needs is null or needs in (select game from available)
    order by md5(today || ':mission:' || id) limit 1
  ), solo_week as (
    select * from (values
      ('w-five', 'Completa cinco diarios esta semana', 5, (select count(*) from done)),
      ('w-days', 'Juega diarios en tres días distintos', 3, (select count(distinct day) from done))
    ) m(id, title, goal, progress)
    order by md5(week || ':mission:' || id) limit 1
  ), chosen as (
    select 1 as ord, 'd-two' as id, 'day' as period, today as since, 'Completa dos diarios distintos' as title, 2 as goal,
      (select count(*) from done where day = today) as progress, false as social
    union all select 2, id, 'day', today, title, goal, progress, false from rotating
    union all select 3, id, 'week', week, title, goal, progress, false from solo_week
    union all select 4, 'w-duel', 'week', week, 'Termina un duelo con un amigo', 1,
      (select count(*) from marvelleague.friend_duels(viewer) d where marvelleague.madrid_day(d.finished) between week and today), true
  )
  select jsonb_agg(jsonb_build_object('id', id, 'period', period, 'title', title, 'goal', goal,
    'progress', least(progress, goal), 'done', progress >= goal, 'social', social, 'code', 'mission:' || id || ':' || since) order by ord)
    into missions from chosen;

  select (select count(*) from marvelleague.rewards r where r.player = viewer and r.reward like 'mission%')
    + (select count(*) from jsonb_array_elements(missions) m where (m->>'done')::boolean
      and not exists (select from marvelleague.rewards r where r.player = viewer and r.reward = m->>'code'))
    into mission_total;

  select jsonb_agg(jsonb_build_object('code', code, 'title', title, 'goal', goal, 'progress', least(progress, goal)) order by ord)
    into milestones from (values
      (1, 'first-game', 'Completa tu primer diario', 1, (profile->>'games')::int),
      (2, 'quiz-perfect', 'Consigue tu primer 10/10 en Quiz', 1, (select count(*) from marvelleague.finished_dailies(viewer) f where f.game = 'quiz' and f.hits = 10)::int),
      (3, 'guesser-five', 'Adivina cinco personajes en Guesser', 5, (select count(*) from marvelleague.finished_dailies(viewer) f where f.game = 'guesser')::int),
      (4, 'duel-first', 'Completa un duelo con un amigo', 1, (select count(*) from marvelleague.friend_duels(viewer))::int),
      (5, 'streak-seven', 'Juega siete días seguidos', 7, (profile->>'bestStreak')::int),
      (6, 'century', 'Suma cien aciertos', 100, (profile->>'hits')::int),
      (7, 'veteran', 'Llega a 1350 XP', 1350, (profile->>'xp')::int),
      (8, 'mission-ten', 'Completa diez misiones', 10, mission_total)
    ) m(ord, code, title, goal, progress);

  with granted as (
    insert into marvelleague.rewards(player, reward)
    select viewer, code from (
      select m->>'code' as code from jsonb_array_elements(missions) m where (m->>'done')::boolean
      union all select m->>'code' from jsonb_array_elements(milestones) m where (m->>'progress')::int >= (m->>'goal')::int
    ) eligible
    on conflict do nothing returning reward
  ) select coalesce(jsonb_agg(reward order by reward), '[]') into fresh from granted;

  return jsonb_build_object('daily', daily_count, 'weekly', weekly_count, 'missions', missions, 'milestones', milestones, 'fresh', fresh,
    'earned', (select coalesce(jsonb_agg(reward order by earned_at desc, reward), '[]') from marvelleague.rewards where player = viewer));
end;
$$;

create function public.ml_today() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
begin
  return jsonb_build_object('day', today, 'games', (
    select coalesce(jsonb_agg(jsonb_build_object('game', game, 'state', state, 'points', points, 'progress', progress, 'total', total) order by game), '[]')
    from (
      select 'quiz' as game, case when a.completed_at is not null then 'done' when a.player is not null then 'started' else 'pending' end as state,
        case when a.completed_at is not null then a.points end as points, coalesce(a.question_index, 0) as progress, 10 as total
      from marvelleague.daily d left join marvelleague.quiz_attempts a on a.day = d.day and a.player = viewer where d.day = today
      union all
      select c.game, case when a.finished_at is not null then 'done' when a.player is not null then 'started' else 'pending' end,
        a.points, coalesce(a.index, 0), m.rounds
      from marvelleague.mode_challenges c join marvelleague.daily_modes m on m.game = c.game
      left join marvelleague.mode_attempts a on a.game = c.game and a.day = c.day and a.player = viewer where c.day = today
      union all
      select 'guesser', case when a.completed_at is not null or a.surrendered_at is not null then 'done' when a.player is not null then 'started' else 'pending' end,
        case when a.surrendered_at is not null then 0 else a.points end, coalesce(cardinality(a.guesses), 0), null
      from marvelleague.guesser_days g left join marvelleague.guesser_attempts a on a.day = g.day and a.player = viewer where g.day = today
    ) games
  ));
end;
$$;

-- Portada coleccionable y cara a cara por amigo. La autorización la decide ml_profile.
create function public.ml_profile_extra(target_handle text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare profile jsonb := public.ml_profile(target_handle);
declare target uuid;
begin
  select id into strict target from marvelleague.players where lower(handle) = lower(profile->>'handle');
  return jsonb_build_object(
    'banner', (select s.banner from marvelleague.profile_style s where s.player = target),
    'rivals', case when target = viewer then (
      select coalesce(jsonb_agg(to_jsonb(r) order by r.games desc, r.handle), '[]') from (
        select d.handle, count(*) as games, count(*) filter (where d.outcome = 1) as wins,
          count(*) filter (where d.outcome = -1) as losses, count(*) filter (where d.outcome = 0) as draws
        from marvelleague.friend_duels(viewer) d
        where not exists (select from marvelleague.profile_style s where s.player = d.friend and not s.duels_friends)
        group by d.handle
      ) r) else '[]'::jsonb end);
end;
$$;

create function public.ml_set_banner(code text) returns void
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
begin
  if code is not null and not exists (select from marvelleague.rewards where player = viewer and reward = code
    and code in ('first-game','century','veteran','streak-seven','quiz-perfect','guesser-five','duel-first','mission-ten')) then
    raise exception 'Elige una portada desbloqueada.';
  end if;
  insert into marvelleague.profile_style(player, banner) values (viewer, code)
  on conflict (player) do update set banner = excluded.banner;
end;
$$;

revoke all on function marvelleague.finished_dailies(uuid), marvelleague.friend_duels(uuid) from public, anon, authenticated;
revoke all on function public.ml_rewards(), public.ml_today(), public.ml_profile_extra(text), public.ml_set_banner(text) from public, anon, authenticated;
grant execute on function public.ml_rewards(), public.ml_today(), public.ml_profile_extra(text), public.ml_set_banner(text) to authenticated;

create or replace function public.ml_save_profile(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare viewer uuid := marvelleague.require_player();
declare draft record;
declare unlocked_rewards text[];
declare cosmetics text[] := array['first-game','century','veteran','streak-seven','quiz-perfect','guesser-five','duel-first','mission-ten'];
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

commit;
