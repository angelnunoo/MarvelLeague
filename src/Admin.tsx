import { useEffect, useState, type FormEvent } from 'react'
import { Download, RefreshCw, Shield } from 'lucide-react'
import { supabase } from './supabase'
import { catalog } from './catalog'

type Overview = {
  users: number; attempts: number; rooms: number; todayModes: number
  players: { handle: string; blocked: boolean }[]
  reports: { id: number; body: string; reason: string; created_at: string }[]
  runs: { game: string; day: string; outcome: string; detail: string | null }[]
  audit: { action: string; occurred_at: string }[]
}

export function Admin() {
  const [overview, setOverview] = useState<Overview>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.rpc('ml_admin_overview').then(({ data, error }) => {
      if (!active) return
      if (error) { setOverview(undefined); setMessage(error.message) }
      else setOverview(data)
    })
    return () => { active = false }
  }, [version])

  async function perform(command: string, payload: Record<string, unknown> = {}) {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.rpc('ml_admin_action', { command, payload })
    setBusy(false)
    setMessage(error?.message ?? 'Cambio guardado.')
    if (!error) setVersion(item => item + 1)
  }

  function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void perform('add-question', {
      game: form.get('game'),
      question: {
        prompt: String(form.get('prompt')).trim(),
        answer: String(form.get('answer')).trim(),
        options: String(form.get('options')).split('\n').map(option => option.trim()).filter(Boolean),
      },
    })
  }

  function download() {
    if (!overview) return
    const url = URL.createObjectURL(new Blob([JSON.stringify(overview, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'marvelleague-admin.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (!overview) return <section className="panel game-panel"><p role="status">{message || 'Comprobando permisos…'}</p><a className="secondary" href="#cuenta">Volver a mi cuenta</a></section>
  return <div className="profile-layout">
    <div className="profile-metrics">
      {[[overview.users, 'Jugadores'], [overview.attempts, 'Intentos diarios'], [overview.rooms, 'Salas creadas'], [overview.todayModes, 'Diarios disponibles']].map(([value, name]) =>
        <article className="panel" key={name}><Shield size={20} /><strong>{value}</strong><span>{name}</span></article>)}
    </div>
    <section className="panel"><div className="game-top"><h2>Automatización</h2><button disabled={busy} onClick={() => void perform('retry')}><RefreshCw size={17} /> Reintentar</button></div>
      <ul className="room-scores">{overview.runs.map((run, index) => <li key={index}><strong>{run.game} · {run.day}</strong><span>{run.detail ?? run.outcome}</span></li>)}</ul>
    </section>
    <section className="panel"><h2>Jugadores</h2>
      <ul className="social-list">{overview.players.map(player => <li key={player.handle}><strong>{player.handle}</strong><button disabled={busy} onClick={() => void perform(player.blocked ? 'unblock' : 'block', { handle: player.handle })}>{player.blocked ? 'Desbloquear' : 'Bloquear'}</button></li>)}</ul>
    </section>
    <section className="panel"><h2>Reportes abiertos</h2>
      {overview.reports.length ? <ul className="social-list">{overview.reports.map(report => <li key={report.id}><div><strong>{report.reason}</strong><p>{report.body}</p></div><button disabled={busy} onClick={() => void perform('resolve', { id: report.id })}>Resolver</button></li>)}</ul> : <p>No hay reportes abiertos.</p>}
    </section>
    <form className="panel profile-form" onSubmit={addQuestion}><h3>Añadir pregunta al banco</h3>
      <label>Modalidad<select name="game">{catalog.filter(([id]) => ['emoji','locations','post-credits','quotes','missing-hero'].includes(id)).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
      <label>Respuesta correcta<input name="answer" maxLength={200} required /></label>
      <label className="profile-span">Pregunta<input name="prompt" maxLength={300} required /></label>
      <label className="profile-span">Opciones, una por línea, incluida la correcta<textarea name="options" rows={4} maxLength={1200} required /></label>
      <button className="primary" disabled={busy}>Añadir pregunta</button>
    </form>
    <section className="panel"><h2>Auditoría</h2>
      <ul className="social-list">{overview.audit.map((entry, index) => <li key={index}><strong>{entry.action}</strong><time dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString('es-ES')}</time></li>)}</ul>
      <button onClick={download}><Download size={17} /> Exportar resumen</button>
    </section>
    <p role="status">{message}</p>
  </div>
}
