import { useEffect, useState } from 'react'
import { Moon, Shield, Sparkles, Zap } from 'lucide-react'
import { catalog } from './catalog'
import { ChallengeInbox } from './Challenges'
import { supabase } from './supabase'

type Row = { handle: string; avatar: string; points: number; position: number; gap: number | null; you: boolean }
type Board = {
  start: string; end: string; closed: boolean; board: Row[]
  highlights: { handle: string; game: string; day: string }[]
  rivalry: { handle: string; wins: number; losses: number; draws: number; room: string } | null
  pending: { room: string; mode: string; deadline: string }[]
}

const avatars = { star: Sparkles, shield: Shield, moon: Moon, bolt: Zap }
const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const deadline = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Madrid' })
const labelDay = (day: string) => date.format(new Date(day))
const competitiveGames = new Set(['quiz', 'guesser', 'higher-lower', 'impostor', 'true-false', 'survival', 'speedrun', 'cast', 'missing-hero', 'movie-link', 'endgame', 'locations', 'post-credits', 'quotes', 'emoji'])

export function SocialBoard({ period }: { period: 'month' | 'week' }) {
  const [offset, setOffset] = useState(0)
  const [game, setGame] = useState('')
  const [data, setData] = useState<Board>()
  const [error, setError] = useState('')
  const weekly = period === 'week'
  useEffect(() => {
    let active = true
    if (!supabase) return
    void supabase.rpc('ml_social_board', { period, periods_ago: offset, game_filter: game || null }).then(result => {
      if (!active) return
      setError(result.error?.message ?? '')
      setData(result.error ? undefined : result.data)
    })
    return () => { active = false }
  }, [period, offset, game])

  function navigate(value: number) {
    setData(undefined)
    setError('')
    setOffset(value)
  }

  return <>
    <section className="panel game-panel">
      <h2>{weekly ? 'Podio semanal' : 'Ranking de amigos'}</h2>
      {weekly ? <div className="friends-actions">
        <button disabled={offset >= 104} onClick={() => navigate(offset + 1)}>Semana anterior</button>
        <button disabled={offset === 0} onClick={() => navigate(offset - 1)}>Semana siguiente</button>
      </div> : <div className="friends-actions">
        <label>Temporada<select value={offset} onChange={event => navigate(Number(event.target.value))}>
          <option value={0}>Este mes</option><option value={1}>Mes anterior</option>
        </select></label>
        <label>Minijuego<select value={game} onChange={event => { setData(undefined); setError(''); setGame(event.target.value) }}>
          <option value="">Todos</option>{catalog.filter(([id]) => competitiveGames.has(id)).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
        </select></label>
      </div>}
      {error ? <p role="alert">{error}</p> : !data ? <p role="status">Cargando marcador…</p> : <>
        <p><strong>{weekly && (data.closed ? 'Semana cerrada · ' : 'En curso · ')}{labelDay(data.start)} – {labelDay(data.end)}</strong></p>
        <p>Cuenta el primer intento competitivo confirmado del diario común. Solo se muestran amistades que comparten su perfil.</p>
        {data.board.length ? <ol className="ranking group-ranking">{data.board.map(row => {
          const Avatar = avatars[row.avatar as keyof typeof avatars] ?? Sparkles
          return <li key={row.handle}><span><strong>#{row.position}</strong> <Avatar size={17} aria-hidden="true" /> {row.you ? row.handle + ' (tú)' : <a href={'#perfil/' + row.handle}>{row.handle}</a>}</span>
            <strong>{row.points} pts{row.gap !== null && <small> · −{row.gap}</small>}</strong></li>
        })}</ol> : <p>Aún no hay resultados para este período.</p>}
      </>}
    </section>
    {weekly && data && <>
      <section className="panel game-panel"><h2>Cara a cara</h2>{data.rivalry
        ? <><p><strong>{data.rivalry.handle}</strong> · {data.rivalry.wins} victorias, {data.rivalry.losses} derrotas y {data.rivalry.draws} empates</p>
          <div className="friends-actions"><a className="secondary" href={'#comparar/' + data.rivalry.handle}>Ver historial</a>
          <a className="secondary" href={'#salas/' + data.rivalry.room}>Abrir último resultado y revancha</a></div></>
        : <p>Aún no hay duelos completos entre amistades visibles para esta semana.</p>}</section>
      <section className="panel game-panel"><h2>Destacados</h2>{data.highlights.length
        ? <ul className="social-list">{data.highlights.map(item => <li key={item.handle + item.day + item.game}>
          <strong>{item.handle}</strong><span>{item.game === 'quiz' ? 'Quiz 10/10' : 'Guesser al primer intento'} · {labelDay(item.day)}</span>
        </li>)}</ul> : <p>Aún no hay destacados.</p>}</section>
      {!data.closed && <section className="panel game-panel"><h2>Pendientes para ti</h2>{data.pending.length
        ? <ul className="social-list">{data.pending.map(item => <li key={item.room}><a href={'#salas/' + item.room}>Jugar turno</a><time dateTime={item.deadline}>{deadline.format(new Date(item.deadline))}</time></li>)}</ul>
        : <><p>Estás al día con tus turnos.</p><a className="secondary" href="#amigos">Desafiar a un amigo</a></>}</section>}
      {!data.closed && <ChallengeInbox onlyPending />}
    </>}
  </>
}

