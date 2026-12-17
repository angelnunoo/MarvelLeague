import { readFile, readdir } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import pg from 'pg'

const projectRef = 'csjbbcyxvixshzfssprl'
const candidates = ['.env.supabase.local', '.env.supabase.local/.env.supabase.local']
let value
for (const path of candidates) {
  try {
    value = parseEnv(await readFile(path, 'utf8')).MARVELLEAGUE_DB_URL
    if (value) break
  } catch (error) {
    if (!['ENOENT', 'EISDIR', 'EPERM'].includes(error.code)) throw error
  }
}

async function migrate(client, upgrade) {
  const base = new URL('../supabase/migrations/', import.meta.url)
  const baseline = '202612110005'
  if (upgrade) {
    await client.query(`
      create table if not exists marvelleague.migrations (
        version text primary key, applied_at timestamptz not null default now()
      );
      alter table marvelleague.migrations enable row level security
    `)
  }
  for (const migration of (await readdir(base)).filter(name => /^\d+_.+\.sql$/.test(name)).sort()) {
    const version = migration.split('_')[0]
    if (upgrade !== (version > baseline)) continue
    if (upgrade && (await client.query('select 1 from marvelleague.migrations where version = $1', [version])).rowCount) continue
    const source = (await readFile(new URL(migration, base), 'utf8')).trim()
    if (!source.startsWith('begin;') || !source.endsWith('commit;')) throw Error('Migración fuera del formato de ensayo.')
    await client.query(source.slice('begin;'.length, -'commit;'.length))
    if (upgrade) await client.query('insert into marvelleague.migrations(version) values ($1)', [version])
    console.log('Migración comprobada: ' + version)
  }
  }

async function testDatabase(client) {
  await client.query("create extension if not exists pgtap with schema extensions")
  const { rows } = await client.query("select n.nspname from pg_extension e join pg_namespace n on n.oid = e.extnamespace where e.extname = 'pgtap'")
  const schema = rows[0].nspname.replaceAll('"', '""')
  await client.query('set local search_path = pg_catalog, public, "' + schema + '"')
  const suites = ['marvelleague.pgtap.sql']
  if ((await client.query("select to_regclass('marvelleague.tournaments') is not null as ready")).rows[0].ready) suites.push('features.pgtap.sql')
  if ((await client.query("select to_regclass('marvelleague.story_bank') is not null as ready")).rows[0].ready) suites.push('challenges.pgtap.sql')
  let expected = 0
  const statements = []
  for (const suite of suites) {
    const source = await readFile(new URL('../supabase/tests/' + suite, import.meta.url), 'utf8')
    const plan = /^select plan\((\d+)\);/i.exec(source)
    if (!plan) throw Error('Falta el plan pgTAP.')
    expected += Number(plan[1])
    statements.push(source.slice(plan[0].length).replace(/select \* from finish\(\);\s*$/i, ''))
  }
  const result = await client.query('select plan(' + expected + ');\n' + statements.join('\n') + '\nselect * from finish();')
  const lines = result.flatMap(item => item.rows.map(row => Object.values(row)[0]))
  for (const line of lines) console.log(line)
  if (lines.filter(line => typeof line === 'string' && /^ok \d+/.test(line)).length !== expected
    || lines.some(line => typeof line === 'string' && /^not ok/.test(line))) throw Error('Falló pgTAP.')
}

async function check() {
  let url
  try { url = new URL(value) }
  catch {
    console.error('Falta una URI PostgreSQL válida en el archivo local.')
    process.exitCode = 1
    return
  }
  const user = decodeURIComponent(url.username)
  const password = decodeURIComponent(url.password)
  const projectMatches = url.hostname === `db.${projectRef}.supabase.co` ||
    (url.hostname.endsWith('.pooler.supabase.com') && user.endsWith(`.${projectRef}`))
  if (!projectMatches || !['postgres:', 'postgresql:'].includes(url.protocol)) {
    console.error('La URI no identifica el proyecto Supabase de MarvelLeague.')
    process.exitCode = 1
    return
  }
  if (!password || /^(?:\[.*\]|<.*>|password|your.password|replace|placeholder)$/iu.test(password)) {
    console.error('La contraseña de la URI falta o es un marcador.')
    process.exitCode = 1
    return
  }

  const ca = await readFile('.env.supabase-ca.crt', 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  const client = new pg.Client({
    host: url.hostname, port: url.port ? Number(url.port) : 5432, user, password,
    database: decodeURIComponent(url.pathname.slice(1)) || 'postgres',
    ssl: { ca, rejectUnauthorized: true }, connectionTimeoutMillis: 10000, statement_timeout: 10000,
  })
  try {
    await client.connect()
    const rehearsal = process.argv.includes('--rehearse')
    const apply = process.argv.includes('--apply')
    const preview = process.argv.includes('--rehearse-upgrade')
    const upgrade = preview || process.argv.includes('--upgrade')
    const verify = process.argv.includes('--test')
    const cronStatus = process.argv.includes('--cron-status')
    const bindAdmin = process.argv.includes('--bind-admin')
    await client.query(rehearsal || apply || upgrade || verify || bindAdmin ? 'begin' : 'begin read only')
    const result = await client.query(`
      select current_setting('server_version') as version,
        exists(select 1 from pg_namespace where nspname = 'marvelleague') as marvelleague_schema,
        exists(select 1 from pg_available_extensions where name = 'pg_cron') as cron_available
    `)
    if (preview && (bindAdmin || apply || rehearsal)) throw Error('Opciones incompatibles.')
    const {rows:[schema]} = await client.query(`
      select to_regclass('marvelleague.migrations') is not null as history,
        to_regclass('marvelleague.challenges') is not null as challenges,
        to_regclass('marvelleague.story_bank') is not null as stories,
        to_regprocedure('public.ml_guesser_archive(date,text[],integer)') is not null as archive
    `)
    const versions = schema.history ? (await client.query('select version from marvelleague.migrations order by version')).rows.map(row=>row.version) : []
    console.log(JSON.stringify({schema,versions}))
    if (upgrade && (schema.challenges !== versions.includes('202612130023') || schema.stories !== versions.includes('202612130024') || schema.archive !== versions.includes('202612130025'))) {
      console.error('Divergencia entre tablas e historial. No se aplicaron migraciones.')
      throw Error('Historial inconsistente')
    }
    if (apply || rehearsal) {
      await client.query("select pg_advisory_xact_lock(hashtext('marvelleague-migrations'))")
      const { rows: [state] } = await client.query("select to_regnamespace('marvelleague') is not null as installed")
      if (state.installed) throw Error('El esquema ya existe. Se canceló la aplicación inicial.')
      await migrate(client, false)
    }
    if (upgrade) {
      await client.query("select pg_advisory_xact_lock(hashtext('marvelleague-migrations'))")
      if (!result.rows[0].marvelleague_schema) throw Error('Se requiere la instalación inicial.')
      await migrate(client, true)
    }
    if (bindAdmin) {
      const bound = await client.query(`
        insert into marvelleague.admins(id)
        select id from auth.users
        where lower(email) = 'angelnuunoo@gmail.com' and email_confirmed_at is not null
        on conflict do nothing
      `)
      const { rows: [admin] } = await client.query(`
        select exists(select 1 from marvelleague.admins a join auth.users u on u.id = a.id
          where lower(u.email) = 'angelnuunoo@gmail.com' and u.email_confirmed_at is not null) as bound,
          exists(select 1 from marvelleague.admins a join auth.users u on u.id = a.id
          join auth.mfa_factors f on f.user_id = u.id where lower(u.email) = 'angelnuunoo@gmail.com'
            and f.factor_type = 'totp' and f.status = 'verified') as totp_verified
      `)
      console.log(JSON.stringify({ admin_inserted: bound.rowCount, ...admin }))
    }
    if (apply || rehearsal || upgrade || verify) await testDatabase(client)
    if (cronStatus && result.rows[0].marvelleague_schema) {
      const { rows } = await client.query(`
        select j.jobname as job, j.active,
          (select r.status from cron.job_run_details r where r.jobid = j.jobid order by r.runid desc limit 1) as last_status
        from cron.job j where j.jobname in ('marvelleague-prepare-quiz','marvelleague-prepare-modes','marvelleague-prepare-guesser')
        order by j.jobname
      `)
      console.log(JSON.stringify(rows))
    }
    await client.query(!preview && (apply || upgrade || bindAdmin) ? 'commit' : 'rollback')
    console.log(JSON.stringify(result.rows[0]))
    if (!preview && (apply || upgrade)) console.log('Migraciones aplicadas y confirmadas.')
    if (rehearsal || preview) console.log('Ensayo finalizado y revertido.')
  } catch (error) {
    const code = typeof error.code === 'string' && /^[A-Z0-9_]{1,48}$/.test(error.code) ? error.code : 'sin código'
    console.error(`La comprobación PostgreSQL no se completó (${code}).`)
    process.exitCode = 1
  } finally {
    await client.query('rollback').catch(() => undefined)
    await client.end().catch(() => undefined)
  }
}

await check()
