begin;

create table marvelleague.daily_modes (
  game text primary key,
  rounds smallint not null check (rounds between 1 and 23),
  seconds smallint check (seconds > 0),
  stop_on_miss boolean not null default false
);
insert into marvelleague.daily_modes values
  ('emoji', 5, null, false), ('cast', 5, null, false), ('locations', 5, null, false), ('post-credits', 5, null, false),
  ('quotes', 5, null, false), ('missing-hero', 5, null, false), ('movie-link', 5, null, false),
  ('higher-lower', 10, null, false), ('impostor', 5, null, false), ('true-false', 15, null, false),
  ('survival', 23, null, true), ('speedrun', 23, 60, false), ('endgame', 5, null, false);

create table marvelleague.daily_question_bank (
  game text references marvelleague.daily_modes,
  question jsonb not null,
  primary key (game, question),
  check (question ? 'answer' and question ? 'prompt' and jsonb_typeof(question -> 'options') = 'array'
    and (question -> 'options') ? (question ->> 'answer'))
);
insert into marvelleague.daily_question_bank(game, question)
select seed.game, entry from (values
  ('emoji', '[{"prompt":"Personaje · 🕷️ 🕸️ 🏙️","answer":"Spider-Man","options":["Spider-Man","Thor","Iron Man","Rocket","Drax"]},{"prompt":"Personaje · 🔨 ⚡ 🌈","answer":"Thor","options":["Thor","Spider-Man","Iron Man","Rocket","Drax"]},{"prompt":"Personaje · 🦾 🔴 ⚙️","answer":"Iron Man","options":["Iron Man","Spider-Man","Thor","Rocket","Drax"]},{"prompt":"Personaje · 🦝 🚀 🛠️","answer":"Rocket","options":["Rocket","Spider-Man","Thor","Iron Man","Drax"]},{"prompt":"Película · 🐈‍⬛ 👑 💎","answer":"Black Panther","options":["Black Panther","Guardians of the Galaxy","Doctor Strange","Spider-Man: No Way Home"]},{"prompt":"Película · 🎧 🌌 🦝 🌱","answer":"Guardians of the Galaxy","options":["Guardians of the Galaxy","Black Panther","Doctor Strange","Spider-Man: No Way Home"]},{"prompt":"Película · 🩺 🌀 ⏳","answer":"Doctor Strange","options":["Doctor Strange","Black Panther","Guardians of the Galaxy","Spider-Man: No Way Home"]},{"prompt":"Película · 🕷️ 🕷️ 🕷️ 🌀","answer":"Spider-Man: No Way Home","options":["Spider-Man: No Way Home","Black Panther","Guardians of the Galaxy","Doctor Strange"]},{"prompt":"Serie · 📺 ❤️ 🧙‍♀️","answer":"WandaVision","options":["WandaVision","Hawkeye","Moon Knight","Agatha All Along"]},{"prompt":"Serie · 🏹 🎄 🐕","answer":"Hawkeye","options":["Hawkeye","WandaVision","Moon Knight","Agatha All Along"]},{"prompt":"Serie · 🌙 🏜️ 🏺","answer":"Moon Knight","options":["Moon Knight","WandaVision","Hawkeye","Agatha All Along"]},{"prompt":"Serie · 🧙‍♀️ 🛣️ 🎶","answer":"Agatha All Along","options":["Agatha All Along","WandaVision","Hawkeye","Moon Knight"]},{"prompt":"Acontecimiento · 🗽 🛸 🌀","answer":"Batalla de Nueva York","options":["Batalla de Nueva York","El Chasquido","Batalla de Wakanda"]},{"prompt":"Acontecimiento · 🫰 💎 🌫️","answer":"El Chasquido","options":["El Chasquido","Batalla de Nueva York","Batalla de Wakanda"]},{"prompt":"Acontecimiento · 🐈‍⬛ 🛡️ 🌾 ⚔️","answer":"Batalla de Wakanda","options":["Batalla de Wakanda","Batalla de Nueva York","El Chasquido"]},{"prompt":"Personaje · 🔪 🔪 🪐","answer":"Drax","options":["Drax","Spider-Man","Thor","Iron Man","Rocket"]}]'::jsonb),
  ('locations', '[{"prompt":"¿Qué lugar es? Reino de Odín al que se llega por el Bifröst.","answer":"Asgard","options":["Asgard","Wakanda","Xandar","Knowhere","Sakaar","Kamar-Taj","Vormir"]},{"prompt":"¿Qué lugar es? País que protege sus reservas de vibranium.","answer":"Wakanda","options":["Wakanda","Asgard","Xandar","Knowhere","Sakaar","Kamar-Taj","Vormir"]},{"prompt":"¿Qué lugar es? Mundo donde está la sede de los Nova Corps.","answer":"Xandar","options":["Xandar","Asgard","Wakanda","Knowhere","Sakaar","Kamar-Taj","Vormir"]},{"prompt":"¿Qué lugar es? Asentamiento dentro de la cabeza de un Celestial.","answer":"Knowhere","options":["Knowhere","Asgard","Wakanda","Xandar","Sakaar","Kamar-Taj","Vormir"]},{"prompt":"¿Qué lugar es? Planeta donde el Gran Maestro organiza combates.","answer":"Sakaar","options":["Sakaar","Asgard","Wakanda","Xandar","Knowhere","Kamar-Taj","Vormir"]},{"prompt":"¿Qué lugar es? Centro de aprendizaje de los Maestros de las Artes Místicas.","answer":"Kamar-Taj","options":["Kamar-Taj","Asgard","Wakanda","Xandar","Knowhere","Sakaar","Vormir"]},{"prompt":"¿Qué lugar es? Planeta donde se esconde la Gema del Alma.","answer":"Vormir","options":["Vormir","Asgard","Wakanda","Xandar","Knowhere","Sakaar","Kamar-Taj"]}]'::jsonb),
  ('post-credits', '[{"prompt":"¿En qué película aparece esta escena de créditos? Nick Fury visita a Tony Stark para hablarle de la Iniciativa Vengadores.","answer":"Iron Man","options":["Iron Man","Thor","The Avengers","Iron Man 3","Guardians of the Galaxy","Thor: The Dark World","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? Nick Fury le muestra el Teseracto a Erik Selvig.","answer":"Thor","options":["Thor","Iron Man","The Avengers","Iron Man 3","Guardians of the Galaxy","Thor: The Dark World","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? El equipo come shawarma después de la batalla.","answer":"The Avengers","options":["The Avengers","Iron Man","Thor","Iron Man 3","Guardians of the Galaxy","Thor: The Dark World","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? Bruce Banner escucha a Tony Stark relatar lo ocurrido, pero se queda dormido.","answer":"Iron Man 3","options":["Iron Man 3","Iron Man","Thor","The Avengers","Guardians of the Galaxy","Thor: The Dark World","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? Howard el Pato aparece entre los restos de la colección.","answer":"Guardians of the Galaxy","options":["Guardians of the Galaxy","Iron Man","Thor","The Avengers","Iron Man 3","Thor: The Dark World","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? Sif y Volstagg entregan el Éter al Coleccionista.","answer":"Thor: The Dark World","options":["Thor: The Dark World","Iron Man","Thor","The Avengers","Iron Man 3","Guardians of the Galaxy","Captain Marvel","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? Goose expulsa el Teseracto en la oficina de Fury.","answer":"Captain Marvel","options":["Captain Marvel","Iron Man","Thor","The Avengers","Iron Man 3","Guardians of the Galaxy","Thor: The Dark World","Spider-Man: Homecoming"]},{"prompt":"¿En qué película aparece esta escena de créditos? El Capitán América da una lección sobre la paciencia.","answer":"Spider-Man: Homecoming","options":["Spider-Man: Homecoming","Iron Man","Thor","The Avengers","Iron Man 3","Guardians of the Galaxy","Thor: The Dark World","Captain Marvel"]}]'::jsonb),
  ('quotes', '[{"prompt":"¿Quién revela públicamente su propia identidad al final de Iron Man?","answer":"Iron Man","options":["Iron Man","Loki","Nick Fury","El Coleccionista","Thor","Hawkeye"]},{"prompt":"¿Quién propone ir a comer shawarma tras la Batalla de Nueva York?","answer":"Iron Man","options":["Iron Man","Loki","Nick Fury","El Coleccionista","Thor","Hawkeye"]},{"prompt":"¿Quién exige que la multitud se arrodille durante la escena de Stuttgart?","answer":"Loki","options":["Loki","Iron Man","Nick Fury","El Coleccionista","Thor","Hawkeye"]},{"prompt":"¿Quién presenta la Iniciativa Vengadores en la escena tras los créditos?","answer":"Nick Fury","options":["Nick Fury","Iron Man","Loki","El Coleccionista","Thor","Hawkeye"]},{"prompt":"¿Quién usa el Teseracto para proponer una colaboración a Erik Selvig?","answer":"Nick Fury","options":["Nick Fury","Iron Man","Loki","El Coleccionista","Thor","Hawkeye"]},{"prompt":"¿A quién explican Sif y Volstagg que no quieren reunir dos gemas en Asgard?","answer":"El Coleccionista","options":["El Coleccionista","Iron Man","Loki","Nick Fury","Thor","Hawkeye"]}]'::jsonb),
  ('missing-hero', '[{"prompt":"Vengadores en Nueva York: Hulk, Black Widow, Captain America, Thor, Hawkeye. ¿Quién falta?","answer":"Iron Man","options":["Iron Man","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Vengadores en Nueva York: Iron Man, Black Widow, Captain America, Thor, Hawkeye. ¿Quién falta?","answer":"Hulk","options":["Hulk","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Vengadores en Nueva York: Iron Man, Hulk, Captain America, Thor, Hawkeye. ¿Quién falta?","answer":"Black Widow","options":["Black Widow","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Vengadores en Nueva York: Iron Man, Hulk, Black Widow, Thor, Hawkeye. ¿Quién falta?","answer":"Captain America","options":["Captain America","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Vengadores en Nueva York: Iron Man, Hulk, Black Widow, Captain America, Hawkeye. ¿Quién falta?","answer":"Thor","options":["Thor","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Vengadores en Nueva York: Iron Man, Hulk, Black Widow, Captain America, Thor. ¿Quién falta?","answer":"Hawkeye","options":["Hawkeye","Star-Lord","Rocket","Groot","Drax"]},{"prompt":"Guardianes de la primera película: Gamora, Rocket, Groot, Drax. ¿Quién falta?","answer":"Star-Lord","options":["Star-Lord","Iron Man","Hulk","Thor","Hawkeye"]},{"prompt":"Guardianes de la primera película: Star-Lord, Rocket, Groot, Drax. ¿Quién falta?","answer":"Gamora","options":["Gamora","Iron Man","Hulk","Thor","Hawkeye"]},{"prompt":"Guardianes de la primera película: Star-Lord, Gamora, Groot, Drax. ¿Quién falta?","answer":"Rocket","options":["Rocket","Iron Man","Hulk","Thor","Hawkeye"]},{"prompt":"Guardianes de la primera película: Star-Lord, Gamora, Rocket, Drax. ¿Quién falta?","answer":"Groot","options":["Groot","Iron Man","Hulk","Thor","Hawkeye"]},{"prompt":"Guardianes de la primera película: Star-Lord, Gamora, Rocket, Groot. ¿Quién falta?","answer":"Drax","options":["Drax","Iron Man","Hulk","Thor","Hawkeye"]}]'::jsonb)
) seed(game, questions), lateral jsonb_array_elements(seed.questions) entry;

create table marvelleague.mode_challenges (
  game text references marvelleague.daily_modes,
  day date not null,
  snap jsonb not null check (jsonb_typeof(snap) = 'array'),
  version smallint not null default 1,
  primary key (game, day)
);
create table marvelleague.mode_attempts (
  player uuid references marvelleague.players on delete cascade,
  game text not null,
  day date not null,
  index smallint not null default 0,
  hits smallint not null default 0 check (hits between 0 and index),
  opened_at timestamptz not null default statement_timestamp(),
  finished_at timestamptz,
  points int check (points between 0 and 1000),
  primary key (player, game, day),
  foreign key (game, day) references marvelleague.mode_challenges,
  check ((points is null) = (finished_at is null))
);
create table marvelleague.mode_runs (
  id bigint generated always as identity primary key,
  game text not null references marvelleague.daily_modes,
  day date not null,
  recorded_at timestamptz not null default now(),
  outcome text not null check (outcome in ('prepared', 'reserve', 'error')),
  detail text
);
alter table marvelleague.daily_modes enable row level security;
alter table marvelleague.daily_question_bank enable row level security;
alter table marvelleague.mode_challenges enable row level security;
alter table marvelleague.mode_attempts enable row level security;
alter table marvelleague.mode_runs enable row level security;

create function marvelleague.mode_pool(game_id text, seed text) returns table (question jsonb)
language sql stable set search_path = '' as $$
  select b.question from marvelleague.daily_question_bank b where b.game = game_id
  union all
  select jsonb_build_object('prompt', '¿A quién interpretó ' || c.debut_actor || ' en ' || c.debut_title || '?',
    'answer', c.name, 'options', jsonb_build_array(c.name) || (
      select jsonb_agg(name) from (
        select name from marvelleague.characters where slug <> c.slug order by md5(seed || c.slug || slug) limit 3
      ) alternatives
    )) from marvelleague.characters c where game_id = 'cast'
  union all
  select jsonb_build_object('prompt', '¿Cuándo se estrenó ' || a.title || ' respecto a ' || b.title || '?',
    'answer', case when a.us_release < b.us_release then 'Antes' else 'Después' end,
    'options', jsonb_build_array('Antes', 'Después'))
  from marvelleague.films a cross join marvelleague.films b where game_id = 'higher-lower' and a.title <> b.title
  union all
  select jsonb_build_object('prompt', f.title || ' pertenece a la fase ' || phase_number || '.',
    'answer', case when f.phase = phase_number then 'Verdadero' else 'Falso' end,
    'options', jsonb_build_array('Verdadero', 'Falso'))
  from marvelleague.films f cross join lateral (values (f.phase::int), (f.phase % 6 + 1)) phase(phase_number)
  where game_id = 'true-false'
  union all
  select jsonb_build_object('prompt', '¿A qué fase pertenece ' || f.title || '?', 'answer', 'Fase ' || f.phase,
    'options', (select jsonb_agg('Fase ' || phase) from generate_series(1,6) phase))
  from marvelleague.films f where game_id in ('survival', 'speedrun')
  union all
  select jsonb_build_object('prompt', '¿Qué película pertenece a otra fase?', 'answer', f.title,
    'options', jsonb_build_array(f.title) || (select jsonb_agg(title) from (
      select title from marvelleague.films other where other.phase = f.phase % 3 + 1
        and other.phase <> f.phase order by md5(seed || f.title || other.title) limit 3
    ) alternatives))
  from marvelleague.films f where game_id = 'impostor'
  union all
  select jsonb_build_object('prompt', '¿Qué película comparten las fichas de ' || a.name || ' y ' || b.name || '?',
    'answer', min(w.film), 'options', jsonb_build_array(min(w.film)) || (
      select jsonb_agg(title) from (
        select title from marvelleague.films f where not exists (
          select 1 from marvelleague.character_works cw where cw.film = f.title and cw.slug in (a.slug, b.slug)
        ) order by md5(seed || a.slug || b.slug || title) limit 3
      ) alternatives
    ))
  from marvelleague.characters a join marvelleague.characters b on a.slug < b.slug
  join marvelleague.character_works w on w.slug = a.slug and w.film is not null
  join marvelleague.character_works v on v.slug = b.slug and v.film = w.film
  where game_id = 'movie-link' group by a.slug, b.slug;
$$;

create function marvelleague.generate_endgame(seed text) returns setof jsonb
language sql stable set search_path = '' as $$
  select picked.question from unnest(array['emoji', 'cast', 'locations', 'higher-lower', 'true-false']) game
  cross join lateral (
    select question from marvelleague.mode_pool(game, seed)
    order by md5(seed || game || question::text), question limit 1
  ) picked
$$;

create function marvelleague.generate_mode(game_id text, target date, variant int default 0) returns jsonb
language sql stable set search_path = '' as $$
  with seed as (select game_id || ':' || target || ':' || variant || ':v1' as value),
  pool as (
    select question from seed, lateral marvelleague.mode_pool(game_id, seed.value) where game_id <> 'endgame'
    union all
    select question from seed, lateral marvelleague.generate_endgame(seed.value) question where game_id = 'endgame'
  ), ordered as (
    select distinct on (question->>'prompt', question->>'answer') question from pool
    order by question->>'prompt', question->>'answer', question
  ), selected as (
    select question, md5(seed.value || question::text) as weight from seed, ordered
    order by weight, question limit (select rounds from marvelleague.daily_modes where game = game_id)
  )
  select jsonb_agg(
    jsonb_set(question, '{options}', (
      select jsonb_agg(option order by md5(seed.value || (question->>'prompt') || option), option) from (
        select option from jsonb_array_elements_text(question->'options') option
        order by (option = question->>'answer') desc, md5(seed.value || option), option limit 4
      ) choices
    )) order by weight, question
  ) from seed, selected
$$;

create function marvelleague.valid_mode(challenge jsonb, count_required integer) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_array_length(challenge) = count_required and not exists (
    select 1 from jsonb_array_elements(challenge) question
    where length(coalesce(question->>'prompt', '')) = 0 or length(coalesce(question->>'answer','')) = 0
      or not ((question->'options') ? (question->>'answer'))
      or jsonb_array_length(question->'options') < 2
      or (select count(distinct value) from jsonb_array_elements_text(question->'options')) <> jsonb_array_length(question->'options')
  ), false)
$$;

create function marvelleague.prepare_modes(first_day date) returns void
language plpgsql set search_path = '' as $$
declare mode marvelleague.daily_modes;
declare target date;
declare snapshot jsonb;
declare variation int;
begin
  perform pg_advisory_xact_lock(hashtext('marvelleague-daily-modes'));
  for mode in select * from marvelleague.daily_modes order by game loop
    for target in select first_day + offset_days from generate_series(0,7) as days(offset_days) loop
      if exists (select 1 from marvelleague.mode_challenges where game = mode.game and day = target) then continue; end if;
      begin
        for variation in 0..4 loop
          snapshot := marvelleague.generate_mode(mode.game, target, variation);
          exit when marvelleague.valid_mode(snapshot, mode.rounds) and not exists (
            select 1 from marvelleague.mode_challenges where game = mode.game
              and day between target - 14 and target + 14 and snap = snapshot
          );
          snapshot := null;
        end loop;
        if snapshot is null then raise exception 'Sin contenido válido y distinto en cinco variantes.'; end if;
        insert into marvelleague.mode_challenges(game, day, snap) values(mode.game, target, snapshot);
        insert into marvelleague.mode_runs(game, day, outcome)
          values(mode.game, target, case when variation = 0 then 'prepared' else 'reserve' end);
      exception when others then
        insert into marvelleague.mode_runs(game, day, outcome, detail) values(mode.game, target, 'error', sqlstate || ': ' || sqlerrm);
      end;
    end loop;
  end loop;
end;
$$;

create function marvelleague.mode_snapshot(attempt marvelleague.mode_attempts, challenge jsonb, seconds int) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('day', attempt.day, 'index', attempt.index, 'total', jsonb_array_length(challenge),
    'expires', case when seconds is not null then attempt.opened_at + make_interval(secs => seconds) end)
  || case when attempt.finished_at is not null then jsonb_build_object('score', attempt.points, 'hits', attempt.hits)
    else (challenge -> attempt.index) - 'answer' end
$$;

create function public.ml_daily_mode(game_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge jsonb;
declare attempt marvelleague.mode_attempts;
declare duration int;
begin
  select c.snap, m.seconds into challenge, duration from marvelleague.mode_challenges c
    join marvelleague.daily_modes m on m.game = c.game where c.game = game_id and c.day = today;
  if not found then raise exception 'El desafío diario de este juego no está disponible.'; end if;
  insert into marvelleague.mode_attempts(player, game, day) values(player_id, game_id, today) on conflict do nothing;
  select a.* into strict attempt from marvelleague.mode_attempts a
    where a.player = player_id and a.game = game_id and a.day = today for update;
  if attempt.finished_at is null and duration is not null and statement_timestamp() >= attempt.opened_at + make_interval(secs => duration) then
    update marvelleague.mode_attempts a set finished_at = statement_timestamp(), points = a.hits * 1000 / jsonb_array_length(challenge)
      where a.player = player_id and a.game = game_id and a.day = today returning a.* into attempt;
  end if;
  return marvelleague.mode_snapshot(attempt, challenge, duration);
end;
$$;

create function public.ml_daily_mode_answer(game_id text, challenge_day date, question_index int, choice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
declare challenge jsonb;
declare question jsonb;
declare attempt marvelleague.mode_attempts;
declare mode marvelleague.daily_modes;
declare expired boolean;
declare correct boolean;
declare last_round boolean;
begin
  if challenge_day is distinct from today then raise exception 'El desafío ha cambiado. Vuelve a abrir el diario.'; end if;
  select a.* into attempt from marvelleague.mode_attempts a
    where a.player = player_id and a.game = game_id and a.day = today for update;
  if not found then raise exception 'Abre el desafío antes de responder.'; end if;
  select c.snap into strict challenge from marvelleague.mode_challenges c where c.game = game_id and c.day = today;
  select * into strict mode from marvelleague.daily_modes m where m.game = game_id;
  if attempt.finished_at is not null or question_index is distinct from attempt.index then
    return marvelleague.mode_snapshot(attempt, challenge, mode.seconds);
  end if;
  expired := mode.seconds is not null and statement_timestamp() >= attempt.opened_at + make_interval(secs => mode.seconds);
  question := challenge -> attempt.index;
  if not expired and (choice is null or length(choice) > 250 or not ((question->'options') ? choice)) then
    raise exception 'Respuesta inválida.';
  end if;
  correct := not expired and (question->>'answer') = choice;
  last_round := expired or (mode.stop_on_miss and not correct) or attempt.index + 1 = mode.rounds;
  update marvelleague.mode_attempts a set index = a.index + (not expired)::int, hits = a.hits + coalesce(correct::int,0),
    finished_at = case when last_round then statement_timestamp() end,
    points = case when last_round then (a.hits + coalesce(correct::int,0)) * 1000 / mode.rounds end
  where a.player = player_id and a.game = game_id and a.day = today returning a.* into attempt;
  return marvelleague.mode_snapshot(attempt, challenge, mode.seconds)
    || jsonb_build_object('previousCorrect', coalesce(correct, false));
end;
$$;

create function public.ml_daily_available() returns table(game text, completed boolean)
language plpgsql stable security definer set search_path = '' as $$
declare player_id uuid := marvelleague.require_player();
declare today date := marvelleague.madrid_day(statement_timestamp());
begin
  return query select c.game, a.finished_at is not null
    from marvelleague.mode_challenges c left join marvelleague.mode_attempts a
      on a.game = c.game and a.day = c.day and a.player = player_id
    where c.day = today order by c.game;
end;
$$;

create function public.ml_daily_archive(game_id text, from_day date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare snapshot jsonb;
begin
  perform marvelleague.require_player();
  if from_day is null or from_day >= marvelleague.madrid_day(statement_timestamp()) then raise exception 'El archivo solo incluye días anteriores.'; end if;
  if game_id = 'quiz' then
    select questions into snapshot from marvelleague.daily where day = from_day;
  else
    select snap into snapshot from marvelleague.mode_challenges where game = game_id and day = from_day;
  end if;
  return snapshot;
end;
$$;

revoke all on function public.ml_daily_mode(text), public.ml_daily_mode_answer(text,date,int,text),
  public.ml_daily_available(), public.ml_daily_archive(text,date) from public, anon, authenticated;
grant execute on function public.ml_daily_mode(text), public.ml_daily_mode_answer(text,date,int,text),
  public.ml_daily_available(), public.ml_daily_archive(text,date) to authenticated;

commit;
