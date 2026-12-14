import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Clock3, Copy, DoorOpen, RotateCcw, UsersRound } from 'lucide-react'
import { supabase } from './supabase'

type Mode = 'duel' | 'teams' | 'last-standing' | 'boss-battle'
type Member = { handle: string; you: boolean; ready: boolean; active: boolean; left: boolean; team: number | null; hits: number; elapsed: number; attempts?: number; answeredRound?: boolean }
type Room = {
  id: string; code: string; mode: Mode; capacity: number; status: 'waiting' | 'playing' | 'finished'
  round: number; deadline: string | null; host: boolean; active: boolean; ready: boolean; rematch: string | null
  answered: boolean; members: Member[]; prompt?: string; options?: string[]; asynchronous?: boolean; invitationOnly?: boolean
}
const labels: Record<Mode, string> = { duel: 'Duelo', teams: 'Batalla por equipos', 'last-standing': 'Last Standing', 'boss-battle': 'Boss Battle' }

function result(room: Room) {
  const members = room.members.filter(member => !member.left)
  if (room.mode === 'boss-battle') {
    const hits = room.members.reduce((total, member) => total + member.hits, 0)
    return hits >= room.capacity * 3 ? '¡Jefe derrotado!' : 'El jefe resistió'
  }
  if (room.mode === 'last-standing') {
    const remaining = members.filter(member => member.active)
    if (remaining.length === 1) return `Victoria de ${remaining[0].handle}`
    if (remaining.length === 0) return 'Empate'
    return 'Empate entre supervivientes'
  }
  const scores = room.mode === 'teams' ? [1, 2].filter(team => members.some(member => member.team === team)).map(team => ({
    handle: `Equipo ${team}`, hits: members.filter(member => member.team === team).reduce((total, member) => total + member.hits, 0),
    elapsed: members.filter(member => member.team === team).reduce((total, member) => total + member.elapsed, 0),
  })) : members
  const [first, second] = [...scores].sort((a, b) => b.hits - a.hits || a.elapsed - b.elapsed)
  if (!first || second && first.hits === second.hits && first.elapsed === second.elapsed) return 'Empate'
  return `Victoria de ${first.handle}`
}

export function Rooms({ playerId, initialMode, initialRoomId }: { playerId: string; initialMode?: Mode; initialRoomId?: string }) {
  const storage = 'marvelleague-room:' + playerId
  const initialRoom = useRef(initialRoomId ?? sessionStorage.getItem(storage))
  const [room, setRoom] = useState<Room>()
  const [mode, setMode] = useState<Mode>(initialMode ?? 'duel')
  const [limit, setLimit] = useState(2)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reconnecting, setReconnecting] = useState(false)
  const sequence = useRef(0)
  const [now, setNow] = useState(() => Date.now())

  const accept = useCallback((data: Room | null) => {
    if (data) sessionStorage.setItem(storage, data.id)
    else sessionStorage.removeItem(storage)
    setRoom(data ?? undefined)
  }, [storage])

  const read = useCallback(async (id: string) => {
    if (!supabase) return
    const order = ++sequence.current
    const { data, error: issue } = await supabase.rpc('ml_room_action', { room_id: id, action: 'state' })
    if (order !== sequence.current) return
    if (!issue && data) {
      accept(data)
      setReconnecting(false)
    }
    if (issue?.code === '42501' || issue?.code === 'P0001') {
      if (initialRoomId === id) setError(issue.message)
      else accept(null)
    } else if (issue) setReconnecting(true)
  }, [accept, initialRoomId])

  useEffect(() => {
    if (initialRoom.current) void read(initialRoom.current)
  }, [read])

  const roomId = room?.id
  useEffect(() => {
    if (!supabase || !roomId) return
    const client = supabase
    const subscription = client.channel('room:' + roomId)
      .on('postgres_changes', { schema: 'public', table: 'ml_room_updates', event: '*', filter: 'room=eq.' + roomId }, () => { void read(roomId) })
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setReconnecting(true)
        if (status === 'SUBSCRIBED') void read(roomId)
      })
    const backup = window.setInterval(() => { void read(roomId) }, 5000)
    return () => { window.clearInterval(backup); void client.removeChannel(subscription) }
  }, [roomId, read])

  useEffect(() => {
    if (!room?.deadline) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [room?.deadline])

  async function call(name: string, params: Record<string, unknown>) {
    if (!supabase || busy) return
    setBusy(true)
    setError('')
    const { data, error: issue } = await supabase.rpc(name, params)
    ++sequence.current
    setBusy(false)
    if (issue) setError(issue.message)
    else accept(data as Room | null)
  }

  function action(value: string, choice?: string) {
    if (!room) return
    void call('ml_room_action', { room_id: room.id, action: value, expected_round: room.round, choice: choice ?? null })
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void call('ml_create_room', { room_mode: mode, member_limit: limit, is_async: new FormData(event.currentTarget).has('async') })
  }

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void call('ml_join_room', { room_code: String(new FormData(event.currentTarget).get('code')).trim() })
  }

  if (!supabase) return <p>Configura Supabase para abrir salas privadas.</p>
  if (!room) return <section className="panel game-panel">
    <h2>Crear sala privada</h2>
    <form className="game-form room-form" onSubmit={create}>
      <label className="game-difficulty">Modalidad<select value={mode} onChange={event => {
        const selected = event.target.value as Mode
        setMode(selected)
        setLimit(selected === 'teams' ? 4 : 2)
      }}>{Object.entries(labels).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
      <label className="game-difficulty">Participantes<select value={limit} onChange={event => setLimit(Number(event.target.value))}>{(mode === 'duel' ? [2] : mode === 'teams' ? [4, 6] : [2, 3, 4, 5, 6, 7, 8]).map(count => <option key={count}>{count}</option>)}</select></label>
      <label className="game-toggle"><input type="checkbox" name="async" /> Asíncrona · 24 h por ronda</label>
      <button className="primary" disabled={busy}>Crear sala</button>
    </form>
    <form className="game-form" onSubmit={join}><label>Código de sala<input name="code" required pattern="[A-Fa-f0-9]{12}" maxLength={12} autoComplete="off" /></label><button disabled={busy}>Unirme</button></form>
    <p role="status">{error}</p>
  </section>

  const wait = room.deadline === null ? null : Math.max(0, Math.ceil((Date.parse(room.deadline) - now) / 1000))
  const timeLeft = wait !== null && wait >= 3600 ? `${Math.floor(wait / 3600)} h ${Math.floor(wait / 60) % 60} min` : `${wait ?? 0} s`
  const bossHits = room.members.reduce((total, member) => total + member.hits, 0)
  return <section className="panel game-panel">
    <div className="game-top"><div><p className="eyebrow"><UsersRound size={16} /> {room.members.length} / {room.capacity} PARTICIPANTES</p><h2>{labels[room.mode]}</h2></div>
      {room.status === 'waiting' && !room.invitationOnly && <button onClick={async () => {
        try { await navigator.clipboard.writeText(room.code); setError('Código copiado.') }
        catch { setError('Copia el código que aparece en la sala.') }
      }}><Copy size={17} /> {room.code}</button>}</div>
    {reconnecting && <p role="status">Reconectando con la sala…</p>}
    {room.asynchronous && <p>Sala asíncrona</p>}
    <ul className="room-scores">{room.members.map(member => <li key={member.handle}><strong>{member.handle}{member.you ? ' · tú' : ''}</strong>
      {member.team && <span>Equipo {member.team}</span>}<span>{member.left ? 'Abandonó' : room.status === 'waiting' ? member.ready ? 'Preparado' : 'Pendiente' : `${member.hits} aciertos${!member.active ? ' · Eliminado' : ''}`}</span>
      {room.status === 'playing' && member.active && member.answeredRound !== undefined && <span>{member.answeredRound ? 'Respondió' : 'Por responder'}</span>}
      {room.status === 'finished' && member.attempts !== undefined && <span>{member.attempts} intentos · {(member.elapsed / 1000).toFixed(1)} s</span>}
    </li>)}</ul>
    {room.mode === 'boss-battle' && room.status !== 'waiting' && <><p>Daño al jefe · {bossHits} / {room.capacity * 3}</p><progress className="round-progress" aria-label="Daño al jefe" value={bossHits} max={room.capacity * 3} /></>}
    {room.status === 'waiting' && <div className="account-actions"><button disabled={busy} onClick={() => action('ready')}>{room.ready ? 'Retirar preparado' : 'Estoy preparado'}</button>
      {room.host && <button className="primary" disabled={busy || room.members.length < room.capacity || room.members.some(member => !member.ready)} onClick={() => action('start')}>Iniciar partida</button>}</div>}
    {room.status === 'playing' && <>
      <div className="game-top"><p className="eyebrow">RONDA {room.round + 1} / 5</p><strong className="game-score"><Clock3 size={15} /> {timeLeft}</strong></div>
      {room.answered || !room.active ? <p>{room.active ? 'Esperando a los demás participantes.' : 'Puedes seguir la partida desde el marcador.'}</p> : <>
        <h3>{room.prompt}</h3>
        <div className="choices">{room.options?.map(option => <button key={option} disabled={busy || wait === 0} onClick={() => action('answer', option)}>{option}</button>)}</div>
      </>}
    </>}
    {room.status === 'finished' && <><h3>{result(room)}</h3>{(room.host || room.rematch) && <button disabled={busy} onClick={() => action(room.host ? 'rematch' : 'join-rematch')}><RotateCcw size={17} /> Revancha</button>}</>}
    <div className="account-actions"><button disabled={busy} onClick={() => action('leave')}><DoorOpen size={17} /> {room.status === 'finished' ? 'Cerrar sala' : 'Abandonar sala'}</button></div>
    <p role="status">{error}</p>
  </section>
}
