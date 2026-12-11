import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Trophy } from 'lucide-react'
import { supabase } from './supabase'

type Tournament = { id: string; name: string; phase: 'waiting' | 'active' | 'finished' }
type Bracket = Tournament & {
  host: boolean; bestOf: number; code: string | null; champion: string | null; participants: string[]
  matches: { round: number; slot: number; first: string | null; second: string | null; winner: string | null; done: boolean; yours: boolean; aWins: number; bWins: number }[]
}

export function Tournaments({ playerId }: { playerId: string }) {
  const [list, setList] = useState<Tournament[]>([])
  const [id, setId] = useState('')
  const [bracket, setBracket] = useState<Bracket>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('ml_tournaments')
    if (error) setMessage(error.message)
    else setList(data)
    if (!id) return
    const details = await supabase.rpc('ml_tournament',{ tournament_id: id })
    if (details.error) setMessage(details.error.message)
    else setBracket(details.data)
  }, [id])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => { void load() }, 5000)
    return () => window.clearInterval(timer)
  }, [load])

  async function act(command: string, values: Record<string, unknown> = {}) {
    if (!supabase || busy) return
    setBusy(true)
    const { data, error } = await supabase.rpc('ml_tournament_action',{ command, payload: { id, ...values } })
    setBusy(false)
    if (error) { setMessage(error.message); return }
    setMessage('')
    if (data.room) {
      sessionStorage.setItem('marvelleague-room:' + playerId,data.room)
      location.hash = 'salas'
    } else {
      setId(data.id)
      await load()
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, command: string) {
    event.preventDefault()
    void act(command,Object.fromEntries(new FormData(event.currentTarget).entries()))
  }

  return <>
    <section className="panel game-panel">
      <h2>Torneos privados</h2>
      <div className="account-actions">{list.map(item => <button key={item.id} aria-pressed={item.id === id} onClick={() => { setBracket(undefined); setId(item.id) }}>{item.name}</button>)}</div>
      {!id && <>
        <form className="game-form" onSubmit={event => submit(event,'create')}>
          <label>Nombre del torneo<input name="name" minLength={3} maxLength={50} required /></label>
          <label className="game-difficulty">Mejor de<select name="bestOf"><option>1</option><option>3</option><option>5</option></select></label>
          <button className="primary" disabled={busy}>Crear torneo</button>
        </form>
        <form className="game-form" onSubmit={event => submit(event,'join')}>
          <label>Código del torneo<input name="code" minLength={12} maxLength={12} required /></label><button disabled={busy}>Unirme</button>
        </form>
      </>}
      <p role="status">{message}</p>
    </section>
    {bracket && <section className="panel game-panel">
      <div className="game-top"><div><p className="eyebrow">MEJOR DE {bracket.bestOf}</p><h2>{bracket.name}</h2></div>
        <button onClick={() => { setId(''); setBracket(undefined) }}>Ver torneos</button></div>
      {bracket.code && <p>Código privado: <strong>{bracket.code}</strong></p>}
      <p>{bracket.participants.length} / 32 participantes · {bracket.participants.join(', ')}</p>
      {bracket.phase === 'waiting' && bracket.host && <button className="primary" disabled={busy || bracket.participants.length < 2} onClick={() => void act('start')}>Publicar cuadro privado</button>}
      {bracket.champion && <p className="game-score"><Trophy size={17} /> Campeón: {bracket.champion}</p>}
      {bracket.matches.length > 0 && <ul className="room-scores">{bracket.matches.map(match => <li key={match.round + ':' + match.slot}>
        <div><small>Ronda {match.round} · Eliminatoria {match.slot + 1}</small><div>{match.first ?? '—'} <strong>{match.aWins} – {match.bWins}</strong> {match.second ?? '—'}</div>
        {match.winner && <small>Clasificado: {match.winner}</small>}</div>
        {match.yours && !match.done && match.first && match.second && <button disabled={busy} onClick={() => void act('match')}>Abrir duelo</button>}
      </li>)}</ul>}
    </section>}
  </>
}
