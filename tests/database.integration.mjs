import { installLocalSchema } from './local-schema.mjs'
import { pgtap } from '@electric-sql/pglite/pgtap'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'

test('PostgreSQL: roles, invitación, MFA, reto reproducible y puntuación única', async () => {
  const db = new PGlite({extensions:{pgtap}})
  try {
    await installLocalSchema(db)
    const { rows:[counts] } = await db.query(`
      select count(*) as total, bool_and(question - array['answer','prompt','options'] = '{}'::jsonb) as clean
      from marvelleague.daily_question_bank b join marvelleague.story_bank s
        on b.question->>'prompt' = s.item->>'prompt'
      where b.game in ('survival','speedrun')
    `)
    assert.equal(Number(counts.total),48)
    assert.equal(counts.clean,true)
    await db.exec('set role authenticated')
    await assert.rejects(db.query('select * from marvelleague.story_bank'))
    await db.exec('reset role')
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
    // PGlite does not ship pg_cron. Exclude only the two scheduler assertions.
    await db.exec('begin; create extension pgtap; select marvelleague.prepare_modes(marvelleague.madrid_day(now())); select marvelleague.prepare_guesser(marvelleague.madrid_day(now()));')
    const suites = await Promise.all(['marvelleague','features','challenges'].map(name=>
      readFile(new URL('../supabase/tests/'+name+'.pgtap.sql',import.meta.url),'utf8')))
    const statements=suites.map(source=>source.replace(/^select plan.*$/m,'').replace(/^select .*from cron[.]job.*$/m,'').replace(/^select [*] from finish.*$/m,'')).join('\n')
    const tap=await db.exec('select plan(38);'+statements+'select * from finish();')
    const lines=tap.flatMap(result=>result.rows.map(row=>String(Object.values(row)[0])))
    assert.deepEqual(lines.filter(line=>line.startsWith('not ok')),[])
    assert.equal(lines.filter(line=>line.startsWith('ok ')).length,38)
    console.log('pgTAP local: 38 pruebas correctas. Cron excluido.')
    await db.exec('rollback')
    const [simulation] = await sql(`
      select count(*) as days, count(distinct q) as distinct_days,
        bool_and(n = 10 and valid) as valid
      from (
        select q, count(*) as n, bool_and(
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
    const [{ questions, day }] = await sql('select questions, day::text from marvelleague.daily order by day limit 1')
    const assume = async (id, aal = 'aal1') => {
      await db.exec('set role authenticated')
      await sql("select set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.aal', $2, false)", [id, aal])
    }
    await db.exec('set role anon')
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
    await assume(ids[1], 'aal2')
    await assert.rejects(sql('select public.ml_create_invite()'), /MFA/)
    await assert.rejects(sql('select questions from marvelleague.daily'), /permission denied/)
    await sql('select public.ml_join($1, $2)', [token, 'Beta'])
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
    assert.equal(Number(leader.points), 2000) // Quiz and Emoji after migration 16
    assert.deepEqual(await sql('select public.ml_player_summary() as summary'), [{ summary: { handle: 'Beta', points: 2000, completedToday: true, friends: 0 } }])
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
    await sql("select public.ml_save_profile('Gamma_2','moon','cosmic','Un perfil de prueba','thor','Thor','Loki',true)")
    assert.equal((await sql('select public.ml_profile() as p'))[0].p.handle, 'Gamma_2')
    await assert.rejects(sql("select public.ml_save_profile('Beta','moon','cosmic','Un perfil de prueba','thor','Thor','Loki',true)"), /ya está ocupado/)
    assert.equal((await sql('select public.ml_profile() as p'))[0].p.handle, 'Gamma_2')
    await sql("select public.ml_save_profile('Gamma','moon','cosmic','Un perfil de prueba','thor','Thor','Loki',true)")
    await assume(ids[1])
    assert.equal((await sql("select public.ml_profile('Gamma') as p"))[0].p.avatar, 'moon')
    assert.equal((await sql('select public.ml_profile() as p'))[0].p.xp, 250)
    await db.exec('reset role')
    await sql("insert into marvelleague.players(id,handle) values($1,'Alpha')",[ids[0]])
    await assume(ids[1])
    const invite = async () => (await sql("select public.ml_challenge('Gamma',true) as id"))[0].id
    const invitation = await invite()
    assert.equal(await invite(), invitation)
    const accept = async () => (await sql('select public.ml_reply_challenge($1,true) as id',[invitation]))[0].id
    await assert.rejects(accept())
    await assume(ids[0])
    await assert.rejects(accept())
    await assume(ids[2])
    const match = await accept()
    assert.equal(await accept(), match)
    const duel = async (round, choice) => (await sql("select public.ml_room_action($1,'answer',$2,$3) as s",[match,round,choice]))[0].s
    for (let i=0;i<5;i++) {
      await assume(ids[2])
      const [{s}] = await sql("select public.ml_room_action($1,'state') as s",[match])
      assert.equal(s.answer, undefined)
      assert.equal((await duel(i,s.options[0])).members[0].hits,null)
      await assume(ids[1])
      const state = await duel(i,s.options[0])
      assert.equal(state.members[1].attempts,i+1)
      if(i===4) assert.equal(state.members[0].hits,state.members[1].hits)
    }
    await assume(ids[2])
    const [{next}] = await sql("select public.ml_room_action($1,'rematch') as next",[match])
    await assume(ids[0])
    await assert.rejects(sql('select public.ml_join_room($1)',[next.code]),/privada/)
    await assume(ids[1])
    await sql("select public.ml_room_action($1,'join-rematch')",[match])
    await sql("select public.ml_room_action($1,'leave')",[next.id])
    await assume(ids[2])
    assert.equal((await sql("select public.ml_room_action($1,'state') as s",[next.id]))[0].s.status,'finished')
    await assume(ids[1])
    const liveInvite = async () => (await sql("select public.ml_challenge('Gamma',false) as id"))[0].id
    const reply = async (id, yes) => (await sql('select public.ml_reply_challenge($1,$2) as room',[id,yes]))[0].room
    const expired = await liveInvite()
    await db.exec('reset role')
    await sql("update marvelleague.challenges set expires=now()-interval '1 minute' where id=$1",[expired])
    await assume(ids[2])
    await assert.rejects(reply(expired,true),/disponible/)
    await assume(ids[1])
    const rejected = await liveInvite()
    await assume(ids[2])
    assert.equal(await reply(rejected,false),null)
    await assert.rejects(reply(rejected,true),/disponible/)
    await assume(ids[1])
    const direct = await liveInvite()
    await assume(ids[2])
    const liveId = await reply(direct,true)
    const live = async (op, round=null, choice=null) =>
      (await sql("select public.ml_room_action($1,$2,$3,$4) as s",[liveId,op,round,choice]))[0].s
    await live('ready')
    await assume(ids[1])
    await live('ready')
    await assume(ids[2])
    let snapshot = await live('start')
    for(let i=0;i<5;i++){
      await assume(ids[1])
      const recovered = await live('state')
      assert.equal(recovered.prompt,snapshot.prompt)
      assert.deepEqual(recovered.options,snapshot.options)
      await live('answer',i,recovered.options[0])
      await assume(ids[2])
      snapshot=await live('answer',i,snapshot.options[0])
    }
    assert.equal(snapshot.status,'finished')
    assert.equal(snapshot.members[0].attempts,5)
    await db.exec("reset role; update marvelleague.rooms set created_at=now()-interval '2 minutes'")
    await assume(ids[1])
    const [{ room }] = await sql("select public.ml_create_room('duel',2::smallint,false) as room")
    const action = async (command, round = null, choice = null) =>
      (await sql('select public.ml_room_action($1, $2, $3, $4) as room', [room.id, command, round, choice]))[0].room
    await assert.rejects(action('start'), /preparados/)
    await action('ready')
    await assume(ids[2])
    await assert.rejects(action('state'), /Sala no disponible/)
    assert.equal(Number((await sql('select count(*) from public.ml_room_updates where room=$1',[room.id]))[0].count), 0)
    assert.equal((await sql('select room from public.ml_room_updates where room=$1',[match])).length,1)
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
    assert.equal((await sql('select public.ml_admin_access() as ok'))[0].ok,true)
    const [{ overview }] = await sql('select public.ml_admin_overview() as overview')
    assert.equal(overview.reports.length, 1)
    await sql("select public.ml_admin_action('resolve',$1)", [{ id: overview.reports[0].id }])
    await db.exec("reset role; do $$ begin for n in 0..45 loop perform marvelleague.prepare_guesser(date '2020-01-01' + n * 8); end loop; end $$")
    const [{ generated, repeat }] = await sql(`
      select count(*) as generated,
        exists(select from marvelleague.guesser_days a join marvelleague.guesser_days b
          on a.target = b.target and b.day > a.day and b.day <= a.day + 14) as repeat
      from marvelleague.guesser_days
    `)
    assert.equal(Number(generated),368)
    assert.equal(repeat,false)
    await sql('select marvelleague.prepare_guesser(marvelleague.madrid_day(now()))')
    const [{ target }] = await sql('select target from marvelleague.guesser_days where day = marvelleague.madrid_day(now())')
    await assume(ids[1])
    await db.exec("reset role; select marvelleague.prepare_quiz(date '2020-01-01')")
    const [{ historical }] = await sql("select target as historical from marvelleague.guesser_days where day=date '2020-01-01'")
    await assume(ids[1])
    const old = async (date,ids=[]) => (await sql('select public.ml_guesser_archive($1,$2,1) as value',[date,ids]))[0].value
    await assert.rejects(old(day),/anteriores/)
    const past='2020-01-01'
    const opened=await old(past)
    assert.equal(opened.finished,false)
    assert.equal(opened.target,undefined)
    assert.equal(opened.clues.length,1)
    await assert.rejects(old(past,[historical,historical]),/Historial/)
    const solved=await old(past,[historical])
    assert.equal(solved.points,0)
    assert.equal(solved.finished,true)
    assert.deepEqual(await old(past,[historical]),solved)
    const [{items}]=await sql("select public.ml_daily_archive('quiz',$1) as items",[past])
    assert.equal(items.length,10)
    for (const [i,q] of items.entries()) {
      assert.deepEqual(Object.keys(q).sort(),['options','prompt'])
      const responses=await Promise.all(q.options.map(option=>sql("select public.ml_archive_check('quiz',$1,$2,$3) as ok",[past,i,option])))
      assert.equal(responses.filter(r=>r[0].ok).length,1)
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
    assert.equal((await sql('select public.ml_player_summary() as summary'))[0].summary.points,2880)
    assert.equal(Number((await sql('select * from public.ml_friends_ranking()'))[0].points),2880)
    assert.equal((await guess('guess',target,0)).rows.length,1)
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
  } finally { await db.close() }
})
