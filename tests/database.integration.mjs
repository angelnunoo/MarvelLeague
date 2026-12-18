import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

test('PostgreSQL: roles, invitación, MFA, reto reproducible y puntuación única', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create publication supabase_realtime;
      create schema auth;
      create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create function auth.jwt() returns jsonb language sql stable as $$
        select jsonb_build_object('aal', current_setting('request.jwt.claim.aal', true))
      $$;
    `)
    for (const migration of ['202612110001_core.sql', '202612110002_films.sql', '202612110004_friends.sql', '202612110005_player_summary.sql', '202612110006_catalogue.sql', '202612110007_profiles.sql', '202612110008_daily_modes.sql', '202612110010_rooms.sql', '202612110011_messages.sql', '202612110012_profile_stats.sql', '202612110013_admin.sql', '202612110014_daily_guesser.sql', '202612110017_alliances.sql', '202612110018_alliance_wars.sql', '202612110019_rewards.sql', '202612110020_profile_guesser.sql', '202612110021_tournaments.sql', '202612110022_daily_validation.sql']) {
      await db.exec(await readFile(new URL('../supabase/migrations/' + migration, import.meta.url), 'utf8'))
    }
    await db.exec(await readFile(new URL('../supabase/migrations/202612140023_social_board.sql', import.meta.url), 'utf8'))
    await db.exec(await readFile(new URL('../supabase/migrations/202612140026_friend_challenges.sql', import.meta.url), 'utf8'))
    await db.exec(await readFile(new URL('../supabase/migrations/202612140027_challenge_reports.sql', import.meta.url), 'utf8'))
    await db.exec(await readFile(new URL('../supabase/migrations/202612140028_profile_customization.sql', import.meta.url), 'utf8'))
    const [{ sunday,winter_monday,summer_monday }] = await db.query(`
      select marvelleague.madrid_week_start('2026-12-13 22:59:59+00')::text as sunday,
        marvelleague.madrid_week_start('2026-12-13 23:00:00+00')::text as winter_monday,
        marvelleague.madrid_week_start('2026-07-12 22:00:00+00')::text as summer_monday
    `).then(result => result.rows)
    assert.deepEqual([sunday,winter_monday,summer_monday],['2026-12-07','2026-12-14','2026-07-13'])
    const ids = ['a', 'b', 'c'].map(letter => `00000000-0000-0000-0000-00000000000${letter}`)
    await db.query('insert into auth.users values ($1, $4, now()), ($2, $5, now()), ($3, $6, now())', [
      ...ids, 'angelnuunoo@gmail.com', 'other@example.test', 'third@example.test',
    ])
    await db.query('insert into marvelleague.admins values ($1)', [ids[0]])
    const sql = async (statement, args) => (await db.query(statement, args)).rows
    const [[first, second]] = (await sql(`
      select marvelleague.prepare_quiz(marvelleague.madrid_day(now())) as first,
        marvelleague.prepare_quiz(marvelleague.madrid_day(now())) as second
    `)).map(Object.values)
    assert.equal(first, 8)
    assert.equal(second, 0)
    const [simulation] = await sql(`
      select count(*) as days, count(distinct q) as distinct_days, count(distinct prompts) as distinct_sets,
        bool_and(n = 10 and valid) as valid
      from (
        select q, array_agg(item->>'prompt' order by item->>'prompt') as prompts, count(*) as n, bool_and(
          exists(select from marvelleague.films f
            where item->>'prompt' = '¿A qué fase pertenece ' || f.title || '?'
            and item->>'answer' = 'Fase ' || f.phase)
        ) as valid
        from generate_series(0, 364) offset_days
        cross join lateral (select marvelleague.generate_quiz(date '2026-01-01' + offset_days) q) snapshot
        cross join lateral jsonb_array_elements(q) item
        group by offset_days, q
      ) verified
    `)
    assert.equal(Number(simulation.days), 365)
    assert.equal(Number(simulation.distinct_days), 365)
    assert.equal(simulation.valid, true)
    console.log('Quiz de fases: ' + simulation.distinct_sets + ' conjuntos distintos en 365 días.')
    const [{ questions, day }] = await sql('select questions, day::text from marvelleague.daily order by day limit 1')
    for (const migration of ['202612140024_narrative_quiz.sql','202612140025_guesser_rotation.sql']) {
      await db.exec(await readFile(new URL('../supabase/migrations/' + migration, import.meta.url), 'utf8'))
    }
    // Banco de historia, archivo y resumen; la importación debe poder repetirse.
    for (const migration of ['202612170029_story_bank.sql','202612170030_archive.sql','202612170031_summary.sql','202612170029_story_bank.sql']) {
      await db.exec(await readFile(new URL('../supabase/migrations/' + migration, import.meta.url), 'utf8'))
    }
    const [stories] = await sql(`
      select count(*) as total, bool_and(b.question - array['answer','prompt','options'] = '{}'::jsonb) as clean
      from marvelleague.daily_question_bank b join marvelleague.story_bank s on b.question->>'prompt' = s.item->>'prompt'
      where b.game in ('survival','speedrun')
    `)
    assert.equal(Number(stories.total),48)
    assert.equal(stories.clean,true)
    // La ampliación de contenido debe poder repetirse.
    for (let pass = 0; pass < 2; pass++) await db.exec(await readFile(new URL('../supabase/migrations/202612170032_content_expansion.sql', import.meta.url), 'utf8'))
    const [{ total: characterTotal }] = await sql('select count(*)::int as total from marvelleague.characters')
    const filmTitles = new Set((await sql('select title from marvelleague.films')).map(row => row.title))
    const local = JSON.parse(await readFile(new URL('../src/content/characters.json', import.meta.url),'utf8'))
    assert.equal(characterTotal, local.filter(item => filmTitles.has(item.debut)).length)
    const expanded = await sql(`
      select game, count(*)::int as days, count(distinct challenge::text)::int as distinct_days,
        bool_and(marvelleague.valid_mode(challenge, rounds)) as valid
      from (select game, rounds, marvelleague.generate_mode(game, date '2027-01-01' + day) as challenge
        from marvelleague.daily_modes cross join generate_series(0, 364) day where game in ('survival','speedrun','emoji','cast')) simulated
      group by game
    `)
    assert.equal(expanded.length, 4)
    for (const mode of expanded) {
      assert.equal(mode.days, 365, mode.game)
      assert.equal(mode.valid, true, mode.game)
      assert.ok(mode.distinct_days >= 360, mode.game)
      console.log(`Reto ampliado ${mode.game}: ${mode.distinct_days} días distintos de 365.`)
    }
    for (let pass = 0; pass < 2; pass++) await db.exec(await readFile(new URL('../supabase/migrations/202612180035_hard_questions.sql', import.meta.url), 'utf8'))
    for (let pass = 0; pass < 2; pass++) await db.exec(await readFile(new URL('../supabase/migrations/202612180036_profile_characters.sql', import.meta.url), 'utf8'))
    assert.equal((await sql('select count(*)::int as total from marvelleague.profile_characters'))[0].total, 156)
    assert.match((await sql("select prosrc from pg_proc where proname = 'ml_player_summary'"))[0].prosrc, /favoriteCharacter/)
    for (let pass = 0; pass < 2; pass++) await db.exec(await readFile(new URL('../supabase/migrations/202612180037_new_character_questions.sql', import.meta.url), 'utf8'))
    for (let pass = 0; pass < 2; pass++) await db.exec(await readFile(new URL('../supabase/migrations/202612180038_same_film_options.sql', import.meta.url), 'utf8'))
    // Cada opción del reparto diario sale en la película de la pregunta siempre que haya personajes suficientes.
    const outside = await sql(`with asked as (
        select c.slug, c.name, c.debut_title, option.value as choice from marvelleague.characters c
        join lateral marvelleague.mode_pool('cast', 'comprobacion') pool on pool.question->>'answer' = c.name
          and pool.question->>'prompt' like '%en ' || c.debut_title || '?'
        cross join lateral jsonb_array_elements_text(pool.question->'options') option)
      select * from asked where (select count(*) from marvelleague.title_cast t where t.title = asked.debut_title) >= 8
        and not exists (select 1 from marvelleague.title_cast t where t.title = asked.debut_title and t.name = asked.choice)`)
    assert.deepEqual(outside, [])
    const castPool = await sql("select question from marvelleague.mode_pool('cast', 'comprobacion')")
    assert.equal(castPool.length, (await sql("select count(*)::int as total from marvelleague.characters"))[0].total, `reparto: ${castPool.length}`)
    for (const { question } of castPool) assert.equal(new Set(question.options).size, 4, question.prompt)
    const practiceBank = JSON.parse(await readFile(new URL('../src/content/quiz.json', import.meta.url),'utf8'))
    const dailyBank = await sql('select item from marvelleague.narrative_quiz_bank order by id')
    assert.deepEqual(dailyBank.map(row => row.item),practiceBank.sort((a,b) => a.id.localeCompare(b.id)))
    const [narrative] = await sql(`
      with days as materialized (
        select marvelleague.generate_quiz(date '2026-01-01' + offset_days) as q
        from generate_series(0,364) as offset_days
      )
      select count(distinct q) as ordered, count(distinct fingerprint) as sets,
        bool_and(n = 10 and works = 10 and valid) as valid
      from days cross join lateral (
        select count(*) as n, count(distinct item->'works'->>0) as works,
          array_agg(item->>'id' order by item->>'id') as fingerprint,
          bool_and(jsonb_array_length(item->'options') = 4 and item->'options' ? (item->>'answer')) as valid
        from jsonb_array_elements(days.q) item
      ) sample
    `)
    assert.equal(Number(narrative.ordered),365)
    assert.ok(Number(narrative.sets) > 300)
    assert.equal(narrative.valid,true)
    assert.deepEqual((await sql('select questions from marvelleague.daily where day = $1',[day]))[0].questions,questions)
    console.log('Quiz narrativo: ' + narrative.sets + ' conjuntos distintos en 365 días.')
    const assume = async (id, aal = 'aal1') => {
      await db.exec('set role authenticated')
      await sql("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.aal', $2, false)", [id, aal])
    }
    await db.exec('set role anon')
    await assert.rejects(sql("select public.ml_social_board('week')"), /permission denied/)
    await assert.rejects(sql('select public.ml_quiz_start()'), /permission denied/)
    await db.exec('reset role')
    const [{ valid }] = await sql('select marvelleague.valid_mode($1::jsonb,1) as valid',
      [JSON.stringify([{ prompt: 'P', answer: 'A', options: null }])])
    assert.equal(valid,false)
    const [{ same }] = await sql('select marvelleague.mode_fingerprint($1) = marvelleague.mode_fingerprint($2) as same', [
      JSON.stringify([{ prompt: 'P', answer: 'A', options: ['A','B'] }]),
      JSON.stringify([{ prompt: 'P', answer: 'A', options: ['B','A'] }]),
    ])
    assert.equal(same,true)
    const simulatedModes = await sql(`
      with samples as materialized (
        select game, rounds, marvelleague.generate_mode(game, date '2026-01-01' + day) as challenge
          from marvelleague.daily_modes cross join generate_series(0, 364) day
      )
      select game, count(*) as days, bool_and(marvelleague.valid_mode(challenge, rounds)) as valid,
        count(distinct challenge) as distinct_days
      from samples group by game
    `)
    assert.equal(simulatedModes.length, 13)
    for (const mode of simulatedModes) {
      assert.equal(Number(mode.days), 365, mode.game)
      assert.equal(mode.valid, true, mode.game)
      assert.ok(Number(mode.distinct_days) >= 360, mode.game)
    }
    await sql('select marvelleague.prepare_modes(marvelleague.madrid_day(now()))')
    assert.equal(Number((await sql("select count(*) from marvelleague.mode_runs where outcome = 'error'"))[0].count), 0)
    const [{snap: emoji}] = await sql("select snap from marvelleague.mode_challenges where game = 'emoji' and day = marvelleague.madrid_day(now())")
    await assume(ids[2])
    await assert.rejects(sql('select public.ml_quiz_start()'), /invitación/)
    await assume(ids[0])
    await assert.rejects(sql('select public.ml_create_invite()'), /MFA/)
    await assume(ids[0], 'aal2')
    const [{ token }] = await sql('select public.ml_create_invite() as token')
    await db.exec('set role anon')
    assert.equal((await sql('select public.ml_check_registration_invite($1) as valid',[token]))[0].valid,true)
    assert.equal((await sql('select public.ml_check_registration_invite($1) as valid',['x'.repeat(64)]))[0].valid,false)
    await assert.rejects(sql('select public.ml_save_profile($1)',[{}]), /permission denied/)
    await assume(ids[1], 'aal2')
    await assert.rejects(sql('select public.ml_create_invite()'), /MFA/)
    await assert.rejects(sql('select questions from marvelleague.daily'), /permission denied/)
    await sql('select public.ml_join($1, $2)', [token, 'Beta'])
    assert.equal((await sql('select public.ml_check_registration_invite($1) as valid',[token]))[0].valid,false)
    await assume(ids[2])
    await assert.rejects(sql('select public.ml_join($1, $2)', [token, 'Gamma']), /caducada/)
    await assume(ids[1])
    const start = async () => (await sql('select public.ml_quiz_start() as state'))[0].state
    const answer = async (index, choice, date = day) => (await sql('select public.ml_quiz_answer($1, $2, $3) as state', [date, index, choice]))[0].state
    assert.deepEqual(await start(), await start())
    assert.equal((await start()).answer, undefined)
    await assert.rejects(answer(0, 'Fase 1', '2020-01-01'), /cambiado/)
    await assert.rejects(answer(0, 'inválida'), /inválida/)
    for (const [index, question] of questions.entries()) {
      const state = await answer(index, question.answer)
      assert.equal(state.index, index + 1)
      assert.equal(state.answer, undefined)
      assert.equal((await answer(index, question.answer)).index, index + 1)
    }
    const [{ state: emojiStart }] = await sql("select public.ml_daily_mode('emoji') as state")
    assert.equal(emojiStart.answer, undefined)
    for (const [index, round] of emoji.entries()) {
      const modeAnswer = () => sql("select public.ml_daily_mode_answer('emoji', $1, $2, $3) as state", [day, index, round.answer])
      assert.equal((await modeAnswer())[0].state.index, index + 1)
      assert.equal((await modeAnswer())[0].state.index, index + 1)
    }
    assert.equal((await sql("select public.ml_daily_mode('emoji') as state"))[0].state.score, 1000)
    await assert.rejects(sql("select public.ml_daily_archive('emoji', $1)", [day]), /días anteriores/)
    assert.equal((await start()).score, 1000)
    const [leader] = await sql('select * from public.ml_ranking()')
    assert.equal(leader.handle, 'Beta')
    assert.equal(Number(leader.points), 1000)
    assert.deepEqual(await sql('select public.ml_player_summary() as summary'), [{ summary: { handle: 'Beta', displayName: 'Beta', favoriteCharacter: null, points: 2000, completedToday: true, friends: 0 } }])
    await assume(ids[0], 'aal2')
    const [{ secondToken }] = await sql('select public.ml_create_invite() as "secondToken"')
    await assume(ids[2])
    await sql('select public.ml_join($1, $2)', [secondToken, 'Gamma'])
    assert.deepEqual(await sql("select * from public.ml_find_players('Bet')"), [{ handle: 'Beta' }])
    await sql("select public.ml_friend_action('Beta', 'request')")
    assert.deepEqual(await sql('select * from public.ml_friends()'), [{ handle: 'Beta', state: 'sent' }])
    await assume(ids[1])
    assert.deepEqual(await sql('select * from public.ml_friends()'), [{ handle: 'Gamma', state: 'received' }])
    await sql("select public.ml_friend_action('Gamma', 'accept')")
    assert.deepEqual(await sql('select * from public.ml_friends()'), [{ handle: 'Gamma', state: 'friend' }])
    await sql("select public.ml_friend_action('Gamma', 'block')")
    await assume(ids[2])
    assert.deepEqual(await sql('select * from public.ml_friends()'), [])
    assert.deepEqual(await sql("select * from public.ml_find_players('Bet')"), [])
    await assert.rejects(sql("select public.ml_friend_action('Beta', 'request')"), /no disponible/)
    await assume(ids[1])
    await sql("select public.ml_friend_action('Gamma', 'unblock')")
    assert.deepEqual(await sql("select * from public.ml_find_players('Gam')"), [{ handle: 'Gamma' }])
    await assert.rejects(sql("select public.ml_profile('Gamma')"), /Perfil no disponible/)
    await sql("select public.ml_friend_action('Gamma', 'request')")
    await assume(ids[2])
    await sql("select public.ml_friend_action('Beta', 'accept')")
    await sql("select public.ml_update_profile('moon','cosmic','Un perfil de prueba','thor','Thor','Loki',true)")
    await assume(ids[1])
    assert.equal((await sql("select public.ml_profile('Gamma') as p"))[0].p.avatar, 'moon')
    assert.equal((await sql('select public.ml_profile() as p'))[0].p.xp, 250)
    const [{ room }] = await sql("select public.ml_create_room('duel',2::smallint,false) as room")
    const action = async (command, round = null, choice = null) =>
      (await sql('select public.ml_room_action($1, $2, $3, $4) as room', [room.id, command, round, choice]))[0].room
    await assert.rejects(action('start'), /preparados/)
    await action('ready')
    await assume(ids[2])
    await assert.rejects(action('state'), /Sala no disponible/)
    assert.equal(Number((await sql('select count(*) from public.ml_room_updates'))[0].count), 0)
    await sql('select public.ml_join_room($1)', [room.code])
    await action('ready')
    await assume(ids[1])
    assert.equal((await action('start')).status, 'playing')
    await db.exec('reset role')
    const [{questions: roomQuestions}] = await sql('select questions from marvelleague.rooms where id = $1', [room.id])
    for (const [index, round] of roomQuestions.entries()) {
      await assume(ids[1])
      assert.equal((await action('state')).answer, undefined)
      assert.equal((await action('answer', index, round.answer)).answered, true)
      assert.equal((await action('answer', index, round.answer)).members[0].hits, index + 1)
      await assume(ids[2])
      const alternative = round.options.find(option => option !== round.answer)
      assert.equal((await action('answer', index, alternative)).status, index === 4 ? 'finished' : 'playing')
    }
    await assume(ids[1])
    const weekly = async (offset = 0) => (await sql("select public.ml_social_board('week',$1) as group_board", [offset]))[0].group_board
    const { board, rivalry, closed, start: weekStart, end: weekEnd } = await weekly()
    assert.equal(rivalry.handle, 'Gamma')
    assert.equal(rivalry.wins, 1)
    assert.equal(rivalry.room, room.id)
    const [{ comparison }] = await sql("select public.ml_compare_friend('Gamma') as comparison")
    assert.equal(comparison.wins,1)
    assert.equal(comparison.recent[0].room,room.id)
    assert.equal(closed, false)
    assert.equal(new Date(weekStart).getUTCDay(), 1)
    assert.equal(new Date(weekEnd).getUTCDay(), 0)
    assert.equal(board.some(row => row.handle === 'Gamma'), false)
    assert.deepEqual(await weekly(), await weekly())
    assert.equal((await weekly(1)).closed, true)
    const rematch = await action('rematch')
    await assume(ids[2])
    assert.equal((await action('join-rematch')).id, rematch.id)
    const [{ messageId }] = await sql("select public.ml_message('Beta','Mensaje privado de prueba') as \"messageId\"")
    await assume(ids[1])
    const [{ messages }] = await sql("select public.ml_chat('Gamma') as messages")
    assert.equal(messages[0].body,'Mensaje privado de prueba')
    await sql('select public.ml_report_message($1,$2)', [messageId,'Reporte de prueba'])
    await assume(ids[0],'aal1')
    await assert.rejects(sql('select public.ml_admin_overview()'), /MFA/)
    await assume(ids[0],'aal2')
    const [{ overview }] = await sql('select public.ml_admin_overview() as overview')
    assert.equal(overview.reports.length, 1)
    await sql("select public.ml_admin_action('resolve',$1)", [{ id: overview.reports[0].id }])
    await db.exec("reset role; do $$ begin for n in 0..45 loop perform marvelleague.prepare_guesser(date '2020-01-01' + n * 8); end loop; end $$")
    const [{ generated, repeat, minimum, characters }] = await sql(`
      select count(*) as generated,
        exists(select from marvelleague.guesser_days a join marvelleague.guesser_days b
          on a.target = b.target and b.day > a.day and b.day <= a.day + 14) as repeat,
        (select min(b.day - a.day) from marvelleague.guesser_days a join marvelleague.guesser_days b
          on a.target = b.target and b.day > a.day) as minimum, count(distinct target) as characters
      from marvelleague.guesser_days
    `)
    assert.equal(Number(generated),368)
    assert.equal(repeat,false)
    console.log('Guesser: ' + characters + ' personajes en 368 fechas, separación mínima de ' + minimum + ' días.')
    await sql('select marvelleague.prepare_guesser(marvelleague.madrid_day(now()))')
    const [{ target }] = await sql('select target from marvelleague.guesser_days where day = marvelleague.madrid_day(now())')
    await assume(ids[1])
    await db.exec("reset role")
    const past = '2020-01-01'
    await sql('select marvelleague.prepare_quiz($1::date)',[past])
    await sql('select marvelleague.prepare_guesser($1::date)',[past])
    const [{ historical }] = await sql('select target as historical from marvelleague.guesser_days where day=$1',[past])
    await assume(ids[1])
    const old = async (date,tried=[]) => (await sql('select public.ml_guesser_archive($1,$2,1) as value',[date,tried]))[0].value
    await assert.rejects(old(day),/anteriores/)
    const opened = await old(past)
    assert.equal(opened.finished,false)
    assert.equal(opened.target,undefined)
    await assert.rejects(old(past,[historical,historical]),/Historial/)
    const solved = await old(past,[historical])
    assert.equal(solved.points,0)
    assert.equal(solved.finished,true)
    const [{ items }] = await sql("select public.ml_daily_archive('quiz',$1) as items",[past])
    assert.equal(items.length,10)
    for (const [i,q] of items.entries()) {
      assert.deepEqual(Object.keys(q).sort(),['options','prompt'])
      const responses = await Promise.all(q.options.map(option=>sql("select public.ml_archive_check('quiz',$1,$2,$3) as ok",[past,i,option])))
      assert.equal(responses.filter(rows=>rows[0].ok).length,1)
    }
    await assert.rejects(sql("select public.ml_archive_check('quiz',$1,0,'test')",[day]),/anteriores/)
    const guess = (command, character = null, attempts = null) =>
      sql('select public.ml_guesser_daily($1,$2,$3,$4) as state', [command,day,attempts,character]).then(rows => rows[0].state)
    const initial = await guess('state')
    assert.equal(initial.target,undefined)
    assert.equal(initial.finished,false)
    assert.equal((await guess('hint','0',0)).points,880)
    assert.equal((await guess('hint','0',0)).hints,1)
    const outcome = await guess('guess',target,0)
    assert.equal(outcome.finished,true)
    assert.equal(outcome.points,880)
    assert.equal((await guess('guess',target,0)).rows.length,1)
    await assume(ids[2])
    await guess('state')
    assert.equal((await guess('give-up',null,0)).surrendered,true)
    const withheld = await guess('guess',target,0)
    assert.equal(withheld.points,0)
    assert.deepEqual(withheld.rows,[])
    assert.equal(withheld.target,undefined)
    await assume(ids[1])
    await sql("select public.ml_report_challenge('guesser',$1,0,'Ficha para revisar')",[day])
    await sql("select public.ml_report_challenge('guesser',$1,0,'Ficha para revisar')",[day])
    await assert.rejects(sql("select public.ml_report_challenge('guesser',$1,5,'Ronda inexistente')",[day]), /no disponible/)
    await db.exec('reset role')
    assert.equal((await sql("select count(*) as n from marvelleague.reports where challenge_game = 'guesser'"))[0].n,1)
    await assume(ids[1])
    const [{ rewards }] = await sql('select public.ml_rewards() as rewards')
    assert.ok(rewards.earned.includes('first-game'))
    assert.equal(rewards.daily,3)
    const [{ rewards: retried }] = await sql('select public.ml_rewards() as rewards')
    assert.deepEqual(retried,rewards)
    assert.equal((await sql('select public.ml_profile() as p'))[0].p.xp,310)
    const alliance = async (command, payload) =>
      (await sql('select public.ml_alliance_action($1,$2) as id',[command,payload]))[0].id
    const attack = await alliance('create',{ name: 'Alianza Alfa' })
    const [{ group }] = await sql('select public.ml_alliance($1) as "group"',[attack])
    await sql('select public.ml_alliance_chat($1,$2)', [attack,'Mensaje de grupo'])
    for (let index = 1; index < 8; index++) await alliance('create',{ name: 'Grupo ' + index })
    await assert.rejects(alliance('create',{ name: 'Novena alianza' }), /ocho alianzas/)
    await assume(ids[2])
    assert.equal(Number((await sql('select count(*) from public.ml_alliance_messages'))[0].count),0)
    const defense = await alliance('create',{ name: 'Alianza Beta' })
    const [{ group: rival }] = await sql('select public.ml_alliance($1) as "group"',[defense])
    await assume(ids[1])
    const [{ warId }] = await sql("select public.ml_war_action($1,'propose',$2) as \"warId\"", [attack,{ code: rival.warCode,duration:1 }])
    await assume(ids[2])
    await sql("select public.ml_war_action($1,'accept',$2)",[defense,{war:warId}])
    const [{ wars }] = await sql('select public.ml_alliance_wars($1) as wars',[defense])
    assert.equal(wars[0].status,'scheduled')
    assert.equal(wars[0].challenger,group.name)
    const tourney = (operation, payload) => sql('select public.ml_tournament_action($1,$2) as result', [operation,payload]).then(rows => rows[0].result)
    const tournament = await tourney('create',{ name: 'Copa de prueba',bestOf:3 })
    const fetchTournament = () => sql('select public.ml_tournament($1) as t',[tournament.id]).then(rows => rows[0].t)
    const privateCode = (await fetchTournament()).code
    await assume(ids[1])
    await tourney('join',{ code: privateCode })
    await assume(ids[2])
    await tourney('start',tournament)
    const nextMatch = await tourney('match',tournament)
    await assume(ids[1])
    assert.equal((await tourney('match',tournament)).room,nextMatch.room)
    await sql("select public.ml_room_action($1,'leave')",[nextMatch.room])
    await assume(ids[2])
    const completed = await fetchTournament()
    assert.equal(completed.champion,'Gamma')
    assert.equal(completed.phase,'finished')
    async function playMode(mode, host, partner, rounds, cooperation) {
      await assume(host)
      const [{ state }] = await sql('select public.ml_create_room($1,2::smallint,false) as state',[mode])
      const step = (command, index = null, choice = null) =>
        sql('select public.ml_room_action($1,$2,$3,$4) as state',[state.id,command,index,choice]).then(rows => rows[0].state)
      await step('ready')
      await assume(partner)
      await sql('select public.ml_join_room($1)',[state.code])
      await step('ready')
      await assume(host)
      await step('start')
      await db.exec('reset role')
      const [{ questions }] = await sql('select questions from marvelleague.rooms where id = $1',[state.id])
      for (let index = 0; index < rounds; index++) {
        const { answer, options } = questions[index]
        await assume(host)
        await step('answer',index,answer)
        await assume(partner)
        const stateAfter = await step('answer',index,cooperation ? answer : options.find(option => option !== answer))
        assert.equal(stateAfter.status,index === rounds - 1 ? 'finished' : 'playing')
        if (!cooperation) assert.equal(stateAfter.members.filter(member => member.active).length,1)
        if (cooperation && index === rounds - 1) assert.equal(stateAfter.members.reduce((total, member) => total + member.hits,0),6)
      }
    }
    await db.exec("reset role; update marvelleague.rooms set created_at = now() - interval '2 minutes'")
    await playMode('last-standing',ids[1],ids[2],1,false)
    await playMode('boss-battle',ids[2],ids[1],3,true)

    await db.exec('reset role')
    await sql("insert into marvelleague.players(id,handle) values ($1,'Alpha')", [ids[0]])
    await sql("update marvelleague.rooms set created_at = now() - interval '2 minutes'")
    await assume(ids[1])
    await sql("select public.ml_friend_action('Alpha','request')")
    await assume(ids[0])
    await sql("select public.ml_friend_action('Beta','accept')")
    await assume(ids[1])
    const [{ id: privateRoom }] = await sql("select public.ml_challenge_friends(array['Alpha','Gamma'],'boss-battle',true) as id")
    assert.equal((await sql("select count(*) as n from public.ml_room_invitations() where room = $1",[privateRoom]))[0].n,2)
    await db.exec('reset role')
    const [{ code }] = await sql('select code from marvelleague.rooms where id = $1',[privateRoom])
    await assume(ids[0])
    await assert.rejects(sql("select public.ml_room_action($1,'state')",[privateRoom]), /Sala no disponible/)
    assert.ok((await sql('select * from public.ml_social_notifications()')).some(item => item.route === 'amigos/retos'))
    await sql('select public.ml_reply_room_invite($1,true)',[privateRoom])
    await sql('select public.ml_reply_room_invite($1,true)',[privateRoom])
    await assume(ids[2])
    await sql('select public.ml_reply_room_invite($1,true)',[privateRoom])
    const playPrivate = (operation, index = null, choice = null) =>
      sql('select public.ml_room_action($1,$2,$3,$4) as state',[privateRoom,operation,index,choice]).then(rows => rows[0].state)
    for (const id of ids) {
      await assume(id)
      assert.equal((await playPrivate('ready')).members.length,3)
    }
    await assume(ids[1])
    assert.equal((await playPrivate('start')).status,'playing')
    assert.ok((await weekly()).pending.some(item => item.room === privateRoom))
    await db.exec('reset role')
    const [{questions: coopQuestions}] = await sql('select questions from marvelleague.rooms where id = $1',[privateRoom])
    for (let index = 0; index < 3; index++) {
      for (const id of ids) {
        await assume(id)
        const state = await playPrivate('answer',index,coopQuestions[index].answer)
        assert.equal(state.answer,undefined)
      }
    }
    assert.equal((await playPrivate('state')).status,'finished')
    // Duelo completo entre dos amistades: invitar, aceptar, jugar las cinco rondas y ver el resultado.
    await assume(ids[1])
    const [{ id: duel }] = await sql("select public.ml_challenge_friends(array['Gamma'],'duel',false) as id")
    await assume(ids[2])
    assert.equal((await sql('select direction, status from public.ml_room_invitations() where room = $1', [duel]))[0].status, 'pending')
    await sql('select public.ml_reply_room_invite($1,true)', [duel])
    const playDuel = (operation, index = null, choice = null) =>
      sql('select public.ml_room_action($1,$2,$3,$4) as state', [duel, operation, index, choice]).then(rows => rows[0].state)
    for (const id of [ids[1], ids[2]]) { await assume(id); await playDuel('ready') }
    await assume(ids[1])
    assert.equal((await playDuel('start')).status, 'playing')
    await db.exec('reset role')
    const [{ questions: duelQuestions }] = await sql('select questions from marvelleague.rooms where id = $1', [duel])
    for (let index = 0; index < 5; index++) {
      await assume(ids[1])
      await playDuel('answer', index, duelQuestions[index].answer)
      await assume(ids[2])
      await playDuel('answer', index, duelQuestions[index].options.find(option => option !== duelQuestions[index].answer))
    }
    await assume(ids[1])
    const finished = await playDuel('state')
    assert.equal(finished.status, 'finished')
    assert.deepEqual(finished.members.map(member => [member.handle, member.hits]).sort(), [['Beta', 5], ['Gamma', 0]])
    const [{ result }] = await sql("select public.ml_compare_friend('Gamma') as result")
    assert.ok(result.wins >= 1)
    assert.equal(result.recent[0].room, duel)

    await assume(ids[1])
    const [{ id: blockedRoom }] = await sql("select public.ml_challenge_friends(array['Gamma'],'duel',false) as id")
    await db.exec('reset role')
    const [{ code: blockedCode }] = await sql('select code from marvelleague.rooms where id = $1',[blockedRoom])
    await assume(ids[2])
    await sql("select public.ml_friend_action('Beta','block')")
    assert.deepEqual(await sql('select * from public.ml_room_invitations() where room = $1',[blockedRoom]),[])
    await assert.rejects(sql('select public.ml_reply_room_invite($1,true)',[blockedRoom]), /no disponible/)
    await assert.rejects(sql('select public.ml_join_room($1)',[blockedCode]), /no disponible/)
    assert.notEqual(code,blockedCode)
    await assume(ids[0])
    await sql("select public.ml_update_profile('star','ember','',null,null,null,true)")
    await db.exec('reset role')
    await sql(`
      insert into marvelleague.quiz_attempts(player,day,question_index,hits,completed_at)
      select p.id,q.day,q.question_index,q.hits,q.completed_at
      from marvelleague.quiz_attempts q cross join marvelleague.players p
      where q.player = $1 and p.id in ($2,$3)
    `,[ids[1],ids[0],ids[2]])
    await assume(ids[1])
    const [{ month }] = await sql("select public.ml_social_board('month',0,'quiz') as month")
    assert.deepEqual(month.board.map(row => [row.handle,row.position,row.gap]),[['Alpha',1,null],['Beta',1,null]])
    assert.equal(month.board[0].points,month.board[1].points)
    assert.equal((await weekly()).board.some(row => row.handle === 'Gamma'),false)

    const own = async () => (await sql('select public.ml_profile() as profile'))[0].profile
    const saveProfile = async payload => (await sql('select public.ml_save_profile($1) as profile',[payload]))[0].profile
    const previous = await own()
    const customization = {
      handle: 'NovaBeta', display_name: 'Piloto Nova', bio: 'Mi equipo', avatar: 'shield', cover: 'cosmic',
      accent: 'teal', avatar_image: null, cover_image: null, show_cover: false, favorite_character: 'thanos', favorite_film: 'Thor',
      favorite_series: 'Loki', favorite_games: ['quiz','guesser'],
      title_reward: 'first-game', frame_reward: 'first-game', badges: ['first-game'],
      share_with_friends: true, activity_friends: false, stats_friends: false, duels_friends: false,
    }
    await assert.rejects(saveProfile({ ...customization, handle: 'ALPHA' }), /ya está en uso/)
    await assert.rejects(saveProfile({ ...customization, badges: ['century'] }), /desbloqueados/)
    await assert.rejects(saveProfile({ ...customization, avatar_image: 'data:image/svg+xml;base64,abc' }), /imagen/)
    assert.equal((await own()).handle,previous.handle)
    const saved = await saveProfile(customization)
    assert.equal(saved.displayName,'Piloto Nova')
    assert.equal(saved.showCover,false)
    assert.equal(saved.handle,'NovaBeta')
    assert.equal(saved.xp,previous.xp)
    assert.deepEqual(saved.recent,previous.recent)
    assert.deepEqual(saved.badges,['first-game'])
    assert.deepEqual(await own(),saved)
    assert.equal(saved.email,undefined)
    await assume(ids[0])
    const [{ friend }] = await sql("select public.ml_profile('NovaBeta') as friend")
    assert.equal(friend.displayName,'Piloto Nova')
    assert.equal(friend.recent,undefined)
    assert.equal(friend.byGame,undefined)
    assert.equal(friend.duels,null)
    await assert.rejects(sql("select public.ml_compare_friend('NovaBeta')"), /no disponible/)
    await assume(ids[2])
    await sql("select public.ml_friend_action('NovaBeta','unblock')")
    await assert.rejects(sql("select public.ml_profile('NovaBeta')"), /Perfil no disponible/)
    await assume(ids[0])
    await sql("select public.ml_friend_action('NovaBeta','block')")
    await assert.rejects(sql("select public.ml_profile('NovaBeta')"), /Perfil no disponible/)
    await assume(ids[1])
    assert.equal((await own()).handle,'NovaBeta')

    await db.exec('reset role')
    await db.exec(await readFile(new URL('../supabase/migrations/202612170034_open_registration.sql', import.meta.url), 'utf8'))
    await db.query('insert into auth.users values ($1, $3, now()), ($2, $4, null)', ['00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', 'abierta@example.test', 'sin@example.test'])
    for (const [id, confirmed] of [['f1', true], ['f2', false]]) {
      await db.exec('set role authenticated')
      await sql("select set_config('request.jwt.claim.sub', $1, false)", ['00000000-0000-0000-0000-0000000000' + id])
      if (confirmed) { await sql("select public.ml_join_open('Abierta')"); await sql("select public.ml_join_open('Abierta')") }
      else await assert.rejects(sql("select public.ml_join_open('SinConfirmar')"), /Confirma tu correo/)
      await db.exec('reset role')
    }
    await db.exec('set role anon')
    await assert.rejects(sql("select public.ml_join_open('Anonimo')"), /permission denied/)
    await db.exec('reset role')
    {
    // Progresión: dos cuentas nuevas recorren los retos de hoy, sus premios, Amigos y un cambio de día.
    await db.exec('reset role')
    await db.exec(await readFile(new URL('../supabase/migrations/202612170033_progression.sql', import.meta.url), 'utf8'))
    await sql('select marvelleague.prepare_quiz(marvelleague.madrid_day(now())), marvelleague.prepare_modes(marvelleague.madrid_day(now())), marvelleague.prepare_guesser(marvelleague.madrid_day(now()))')
    const [dana, eli] = ['d', 'e'].map(letter => `00000000-0000-0000-0000-00000000000${letter}`)
    await db.query('insert into auth.users values ($1, $3, now()), ($2, $4, now())', [dana, eli, 'dana@example.test', 'eli@example.test'])
    await sql("insert into marvelleague.players(id, handle) values ($1, 'Dana'), ($2, 'Eli')", [dana, eli])
    await sql("insert into marvelleague.profiles(player, share_with_friends) values ($1, true), ($2, true)", [dana, eli])
    await sql('insert into marvelleague.friendships(first_player, second_player, requested_by, accepted_at) values ($1, $2, $1, now())', [dana, eli])
    const [{ today }] = await sql('select marvelleague.madrid_day(now())::text as today')
    const [{ snap }] = await sql("select snap from marvelleague.mode_challenges where game = 'emoji' and day = $1", [today])
    const [{ personaje }] = await sql('select target as personaje from marvelleague.guesser_days where day = $1', [today])
    const rpc = async (statement, args) => (await sql(`select ${statement} as value`, args))[0].value
    await assume(dana)
    const before = await rpc('public.ml_today()')
    assert.equal(before.day, today)
    assert.equal(before.games.find(item => item.game === 'emoji').state, 'pending')
    assert.equal(before.games.length, 15)
    assert.equal((await rpc('public.ml_rewards()')).fresh.length, 0)
    await rpc("public.ml_daily_mode('emoji')")
    let result
    for (const [round, question] of snap.entries()) {
      result = await rpc("public.ml_daily_mode_answer('emoji', $1, $2, $3)", [today, round, question.answer])
    }
    assert.equal(result.score, 1000)
    const retried = await rpc("public.ml_daily_mode_answer('emoji', $1, $2, $3)", [today, 4, snap[4].answer])
    assert.equal(retried.score, 1000)
    await rpc("public.ml_guesser_daily()")
    const solved = await rpc("public.ml_guesser_daily('guess', $1, 0, $2)", [today, personaje])
    assert.equal(solved.points, 1000)
    const granted = await rpc('public.ml_rewards()')
    assert.ok(granted.fresh.includes('first-game'))
    assert.ok(granted.fresh.includes('mission:d-two:' + today))
    assert.deepEqual((await rpc('public.ml_rewards()')).fresh, [])
    const profile = await rpc('public.ml_profile()')
    assert.equal(profile.xp, 100 + 60)
    assert.equal(profile.monthlyPoints, 2000)
    await assert.rejects(rpc("public.ml_set_banner('century')"), /desbloqueada/)
    await rpc("public.ml_set_banner('first-game')")
    assert.equal((await rpc('public.ml_profile_extra()')).banner, 'first-game')
    assert.equal((await rpc('public.ml_today()')).games.find(item => item.game === 'guesser').state, 'done')
    await assume(eli)
    const week = await rpc("public.ml_social_board('week')")
    assert.equal(week.board.find(row => row.handle === 'Dana').points, 2000)
    assert.equal((await rpc("public.ml_profile_extra('Dana')")).rivals.length, 0)
    await assume(ids[2])
    await assert.rejects(rpc("public.ml_profile_extra('Dana')"), /Perfil no disponible/)
    await db.exec('set role anon')
    await assert.rejects(sql('select public.ml_today()'), /permission denied/)
    // Cambio de día: lo jugado ayer no ocupa el intento de hoy ni se puede contestar con la fecha anterior.
    await db.exec('reset role')
    await sql("insert into marvelleague.mode_challenges(game, day, snap) values ('emoji', $1::date - 1, $2) on conflict do nothing", [today, JSON.stringify(snap)])
    await sql("update marvelleague.mode_attempts set day = $1::date - 1 where player = $2 and game = 'emoji'", [today, dana])
    await assume(dana)
    assert.equal((await rpc('public.ml_today()')).games.find(item => item.game === 'emoji').state, 'pending')
    await assert.rejects(rpc("public.ml_daily_mode_answer('emoji', $1::date - 1, 0, $2)", [today, snap[0].answer]), /ha cambiado/)
    assert.ok(!(await rpc('public.ml_rewards()')).fresh.includes('first-game'))
    }
  } finally { await db.close() }
})
