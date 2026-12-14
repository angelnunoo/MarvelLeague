import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'

type Invite = {
  room: string; handle: string; direction: 'received' | 'sent'; status: 'pending' | 'accepted' | 'declined' | 'expired' | 'playing' | 'finished'
  expires: string; asynchronous: boolean; mode: 'duel' | 'last-standing' | 'boss-battle'
}
const modeNames = { duel: 'Duelo', 'last-standing': 'Last Standing', 'boss-battle': 'Boss Battle' }
const statusNames = { pending: 'Pendiente', accepted: 'Aceptado', declined: 'Rechazado', expired: 'Caducado', playing: 'En curso', finished: 'Terminado' }
const dateTime = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' })

export function SocialNotifications() {
  const [items, setItems] = useState<{ id: string; label: string; route: string }[]>([])
  const [read, setRead] = useState<string[]>([])
  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    const refresh = async () => {
      const { data, error } = await client.rpc('ml_social_notifications')
      if (active && !error) setItems(data)
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 15000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  if (!items.length) return null
  const unseen = items.filter(item => !read.includes(item.id)).length
  return <details className="panel game-panel">
    <summary>Notificaciones{unseen > 0 && ' · ' + unseen + ' nuevas'}</summary>
    <ul className="social-list">{items.map(item => <li key={item.id}>
      <a href={'#' + item.route} onClick={() => setRead(previous => previous.includes(item.id) ? previous : [...previous, item.id])}>{item.label}</a>
    </li>)}</ul>
  </details>
}

type Comparison = {
  wins: number; losses: number; draws: number
  recent: { room: string; ended_at: string | null; hits: number; friend_hits: number; outcome: 'win' | 'loss' | 'draw' }[]
}

export function FriendComparison({ handle }: { handle: string }) {
  const [results, setResults] = useState<Comparison>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void supabase?.rpc('ml_compare_friend', { target_handle: handle }).then(result => {
      if (!active) return
      if (result.error) setError(result.error.message)
      else setResults(result.data)
    })
    return () => { active = false }
  }, [handle])
  const outcomes = { win: 'Victoria', loss: 'Derrota', draw: 'Empate' }
  return <section className="panel game-panel">
    <h2>Tú vs. {handle}</h2>
    {error ? <p role="alert">{error}</p> : !results ? <p role="status">Cargando historial…</p> : <>
      <p>{results.wins} victorias, {results.losses} derrotas y {results.draws} empates en duelos mixtos de Endgame.</p>
      <h3>Últimos enfrentamientos</h3>
      {results.recent.length ? <ul className="social-list">{results.recent.map(match => <li key={match.room}>
        <div><strong>{outcomes[match.outcome]} · {match.hits}–{match.friend_hits}</strong>
          {match.ended_at && <small><time dateTime={match.ended_at}>{dateTime.format(new Date(match.ended_at))}</time></small>}</div>
        <a className="secondary" href={'#salas/' + match.room}>Abrir resultado</a>
      </li>)}</ul> : <p>Aún no tenéis duelos completos.</p>}
      <a className="primary" href={'#retar/' + handle}>{results.recent.length ? 'Revancha' : 'Desafiar'}</a>
    </>}
  </section>
}

export function InviteFriend({ handle }: { handle: string }) {
  const [mode, setMode] = useState<Invite['mode']>('duel')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const values = new FormData(event.currentTarget)
    const second = String(values.get('friend') ?? '').trim()
    setBusy(true)
    setMessage('')
    const { data, error } = await supabase.rpc('ml_challenge_friends', {
      handles: second ? [handle, second] : [handle], room_mode: mode, is_async: values.get('timing') === 'async',
    })
    setBusy(false)
    if (error) setMessage(error.message)
    else location.hash = 'salas/' + data
  }

  return <section className="panel game-panel">
    <h2>Invitar a {handle}</h2>
    <form onSubmit={submit}>
      <label>Modalidad de sala<select value={mode} onChange={event => setMode(event.target.value as Invite['mode'])}>
        {Object.entries(modeNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      {mode === 'duel' ? <p>El duelo admite dos jugadores. La sala usa preguntas mixtas de Endgame.</p> :
        <label>Otra amistad (opcional)<input name="friend" autoComplete="off" pattern="[A-Za-z0-9_]{3,24}" /></label>}
      <label>Ritmo<select name="timing"><option value="live">En directo</option><option value="async">Asíncrono</option></select></label>
      <button className="primary" disabled={busy}>Enviar invitación</button>
    </form>
    <p role="status">{message}</p>
  </section>
}

export function ChallengeInbox({ onlyPending = false }: { onlyPending?: boolean }) {
  const [items, setItems] = useState<Invite[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const client = supabase
    if (!client) return
    let active = true
    const refresh = async () => {
      const result = await client.rpc('ml_room_invitations')
      if (!active) return
      if (result.error) setError(result.error.message)
      else setItems(result.data)
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 15000)
    return () => { active = false; window.clearInterval(timer) }
  }, [revision])

  async function respond(room: string, accept: boolean) {
    if (!supabase || busy) return
    setBusy(true)
    setError('')
    const { error: issue } = await supabase.rpc('ml_reply_room_invite', { room_id: room, accept })
    setBusy(false)
    if (issue) { setError(issue.message); return }
    if (accept) location.hash = 'salas/' + room
    else setRevision(value => value + 1)
  }

  const groups = [
    { label: 'Recibidos', items: items?.filter(item => item.direction === 'received' && item.status === 'pending') },
    { label: 'Enviados', items: items?.filter(item => item.direction === 'sent' && item.status === 'pending') },
    { label: 'En curso', items: items?.filter(item => item.status === 'accepted' || item.status === 'playing') },
    { label: 'Terminados', items: items?.filter(item => ['finished','expired','declined'].includes(item.status)) },
  ]
  if (onlyPending && items && groups[0].items?.length === 0 && !error) return null

  return <section className="panel game-panel">
    <h2>{onlyPending ? 'Retos por aceptar' : 'Invitaciones a retos'}</h2>
    {error && <p role="alert">{error}</p>}
    {!items && !error && <p role="status">Cargando invitaciones…</p>}
    {(onlyPending ? groups.slice(0, 1) : groups).map(group => group.items && (
      <div key={group.label}>
        {!onlyPending && <h3>{group.label}</h3>}
        {group.items.length === 0 ? <p>Sin invitaciones en este apartado.</p> : <ul className="social-list">
          {group.items.map(item => <li key={item.room + item.handle}><div>
            <strong>{item.handle} · {modeNames[item.mode]}</strong>
            <small>{item.asynchronous ? 'Asíncrono' : 'En directo'} · {statusNames[item.status]}</small>
            {item.status === 'pending' && <small>Caduca el <time dateTime={item.expires}>{dateTime.format(new Date(item.expires))}</time></small>}
          </div>
            {item.direction === 'received' && item.status === 'pending' ? <div className="friends-actions">
              <button disabled={busy} onClick={() => void respond(item.room, true)}>Aceptar</button>
              <button disabled={busy} onClick={() => void respond(item.room, false)}>Rechazar</button>
            </div> : !['declined','expired'].includes(item.status) && <a className="secondary" href={'#salas/' + item.room}>
              {item.status === 'finished' ? 'Ver resultado' : 'Abrir sala'}
            </a>}
          </li>)}
        </ul>}
      </div>
    ))}
  </section>
}

