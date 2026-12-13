import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

async function local(path) {
  try { return parseEnv(await readFile(path, 'utf8')) }
  catch (error) {
    if (!['ENOENT','EISDIR','EPERM'].includes(error.code)) throw error
    return {}
  }
}

const primary = await local('.env.supabase.local')
const nested = await local('.env.supabase.local/.env.supabase.local')
const settings = { ...nested, ...primary }
const publicSettings = { ...await local('.env.example'), ...await local('.env.local') }
const serviceKey = settings.MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY
const host = 'https://csjbbcyxvixshzfssprl.supabase.co'
if (!serviceKey || publicSettings.VITE_SUPABASE_URL !== host) {
  console.error('Falta la clave de servicio local del entorno de desarrollo.')
  process.exit(1)
}

let postgres
try { postgres = new URL(settings.MARVELLEAGUE_DB_URL) }
catch { console.error('Falta una URI PostgreSQL válida en .env.supabase.local.'); process.exit(1) }
if (!(postgres.hostname === 'db.csjbbcyxvixshzfssprl.supabase.co' ||
  postgres.hostname.endsWith('.pooler.supabase.com') && postgres.username.endsWith('.csjbbcyxvixshzfssprl'))) {
  console.error('La URI no identifica el mismo proyecto de desarrollo.')
  process.exit(1)
}
const ca = await readFile('.env.supabase-ca.crt', 'utf8').catch(error=>{ if(error.code!=='ENOENT') throw error })
const db = new pg.Client({
  host: postgres.hostname, port: Number(postgres.port || 5432), user: decodeURIComponent(postgres.username),
  password: decodeURIComponent(postgres.password), database: postgres.pathname.slice(1) || 'postgres',
  ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10000,
})
const options = { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
const admin = createClient(host, serviceKey, options)
const accounts = []
const tag = randomUUID().replaceAll('-','').slice(0,10)
const call = async (client, routine, params = {}) => {
  const { data, error } = await client.rpc(routine, params)
  if (error) throw Error(routine + ' · ' + (error.code ?? 'sin código'))
  return data
}
let connected = false

try {
  await db.connect()
  connected = true
  for (let index = 0; index < 3; index++) {
    const handle = 'mlqa_' + tag + index
    const email = handle + '@example.com'
    const password = randomBytes(32).toString('base64url')
    const invite = randomBytes(32).toString('hex')
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
    if (error || !data.user) throw Error('Supabase Auth no creó la cuenta temporal.')
    const client = createClient(host, publicSettings.VITE_SUPABASE_PUBLISHABLE_KEY, options)
    accounts.push({ id: data.user.id, client, handle, invite })
    const { data: login, error: loginError } = await client.auth.signInWithPassword({ email, password })
    assert.equal(loginError, null)
    assert.equal(login.session.user.id, data.user.id)
    assert.ok(login.session.access_token)
    await db.query("insert into marvelleague.invites(token_hash) values(encode(sha256(convert_to($1,'UTF8')),'hex'))", [invite])
    await call(client, 'ml_join', { invite, handle })
  }

  const [a,b,c] = accounts
  const getProfile = await call(a.client, 'ml_profile')
  assert.equal(getProfile.handle, a.handle)
  assert.ok((await c.client.rpc('ml_profile', { target_handle: a.handle })).error)
  assert.ok((await a.client.rpc('ml_admin_overview')).error)
  const room = await call(a.client, 'ml_create_room', { room_mode: 'duel', member_limit: 2, is_async: false })
  assert.ok((await c.client.rpc('ml_room_action', { room_id: room.id, action: 'state' })).error)
  assert.deepEqual((await c.client.from('ml_room_updates').select().eq('room',room.id)).data, [])
  await call(b.client, 'ml_join_room', { room_code: room.code })
  const action = (client, name, extra = {}) => call(client, 'ml_room_action', { room_id: room.id, action: name, ...extra })
  await Promise.all([action(a.client,'ready'), action(b.client,'ready')])
  await action(a.client,'start')
  const [{ questions }] = (await db.query('select questions from marvelleague.rooms where id = $1', [room.id])).rows
  for (const [index, question] of questions.entries()) {
    const wrong = question.options.find(value => value !== question.answer)
    await Promise.all([
      action(a.client,'answer',{ expected_round: index, choice: question.answer }),
      action(a.client,'answer',{ expected_round: index, choice: question.answer }),
      action(b.client,'answer',{ expected_round: index, choice: wrong }),
    ])
  }
  const reconnected = await action(a.client,'state')
  assert.equal(reconnected.status,'finished')
  assert.deepEqual(reconnected.members.map(item => item.hits),[5,0])
  assert.equal(reconnected.answer, undefined)

  await call(a.client,'ml_friend_action',{ target_handle: b.handle, operation: 'request' })
  await call(b.client,'ml_friend_action',{ target_handle: a.handle, operation: 'accept' })
  for (const is_async of [false,true]) {
    const params = { target_handle:b.handle,is_async }
    const invitation = await call(a.client,'ml_challenge',params)
    assert.equal(await call(a.client,'ml_challenge',params),invitation)
    const accept = {invitation,participate:true}
    assert.ok((await c.client.rpc('ml_reply_challenge',accept)).error)
    assert.ok(!(await call(c.client,'ml_challenges')).some(item=>item.id===invitation))
    const room_id = await call(b.client,'ml_reply_challenge',accept)
    assert.equal(await call(b.client,'ml_reply_challenge',accept),room_id)
    const play = (user,action,rest={})=>call(user.client,'ml_room_action',{room_id,action,...rest})
    await assert.rejects(play(c,'state'))
    if(!is_async) {
      await Promise.all([play(a,'ready'),play(b,'ready')])
      await play(b,'start')
    }
    for(let i=0;i<5;i++){
      const [left,right]=await Promise.all([play(a,'state'),play(b,'state')])
      assert.equal(left.prompt,right.prompt)
      assert.deepEqual(left.options,right.options)
      assert.equal(left.answer,undefined)
      const request={expected_round:i,choice:left.options[0]}
      await play(a,'answer',request)
      const duplicate=await play(a,'answer',request)
      assert.equal(duplicate.members.find(member=>member.you).attempts,i+1)
      if(is_async) assert.ok(duplicate.members.every(member=>member.hits===null))
      await play(b,'answer',request)
    }
    const completed=await play(a,'state')
    assert.equal(completed.status,'finished')
    assert.equal(completed.members[0].hits,completed.members[1].hits)
  }
  await call(a.client,'ml_message',{ partner: b.handle, message_body: 'Prueba automatizada privada' })
  assert.equal((await call(b.client,'ml_chat',{ partner: a.handle })).length,1)
  assert.deepEqual((await c.client.from('ml_messages').select()).data,[])
  await call(b.client,'ml_friend_action',{ target_handle: a.handle, operation: 'block' })
  assert.ok((await a.client.rpc('ml_message',{ partner: b.handle, message_body: 'Prueba del bloqueo' })).error)
  assert.ok((await a.client.rpc('ml_challenge',{target_handle:b.handle,is_async:false})).error)
  console.log('Tres sesiones Auth reales: permisos, sala simultánea, reconexión, chat y bloqueo verificados.')
} catch (error) {
  const category = error instanceof Error ? error.name : 'error'
  console.error('Falló la prueba de autenticación de desarrollo (' + category + ').')
  process.exitCode = 1
} finally {
  for (const account of accounts.reverse()) {
    const { error } = await admin.auth.admin.deleteUser(account.id)
    if (error) { console.error('No se pudo retirar una cuenta temporal.'); process.exitCode = 1 }
    if (connected) await db.query("delete from marvelleague.invites where token_hash = encode(sha256(convert_to($1,'UTF8')),'hex')", [account.invite]).catch(() => { process.exitCode = 1 })
    await account.client.auth.signOut({ scope: 'local' })
  }
  if (connected) await db.end()
}
