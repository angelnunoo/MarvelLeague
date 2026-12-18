import { useEffect, useState } from 'react'
import { Check, Clock3, Play } from 'lucide-react'
import { Art, gameLook } from './art'
import { catalog } from './catalog'
import { nextMadridDay } from './engine'
import { supabase } from './supabase'

export const featured = ['guesser', 'emoji', 'quiz']
export const gameName = (id: string) => catalog.find(([game]) => game === id)?.[1] ?? id
type Game = { game: string; state: 'done' | 'started' | 'pending'; points: number | null; progress: number; total: number | null }
export type Mission = { id: string; period: 'day' | 'week'; title: string; goal: number; progress: number; done: boolean; social: boolean }

async function loadGames(): Promise<Game[]> {
  const full = await supabase!.rpc('ml_today')
  if (!full.error && Array.isArray(full.data?.games)) return full.data.games
  // Servidor sin la migración 033: solo se conoce disponibilidad y si está completado.
  const basic = await supabase!.rpc('ml_daily_available')
  if (basic.error) throw Error(basic.error.message)
  return (basic.data as { game: string; completed: boolean }[]).map(row => ({ game: row.game, state: row.completed ? 'done' : 'pending', points: null, progress: 0, total: null }))
}

export function Today({ compact = false }: { compact?: boolean }) {
  const [games, setGames] = useState<Game[]>()
  const [missions, setMissions] = useState<Mission[]>([])
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    if (!supabase) return
    loadGames().then(list => { if (active) { setGames(list); setError('') } }, issue => { if (active) setError(issue.message) })
    if (!compact) void supabase.rpc('ml_rewards').then(({ data }) => { if (active && Array.isArray(data?.missions)) setMissions(data.missions) })
    return () => { active = false }
  }, [revision, compact])

  // Al pasar la medianoche de Madrid se vuelven a pedir los retos.
  useEffect(() => {
    const timer = window.setTimeout(() => setRevision(n => n + 1), nextMadridDay(new Date()) - Date.now() + 1000)
    return () => clearTimeout(timer)
  }, [revision])

  if (error) return <section className="panel"><p role="alert">No se pudieron cargar los retos de hoy. {error}</p><button onClick={() => setRevision(n => n + 1)}>Reintentar</button></section>
  if (!games) return <section className="panel"><p role="status">Cargando los retos de hoy…</p></section>
  const done = games.filter(item => item.state === 'done').length
  const order = (game: string) => { const index = featured.indexOf(game); return index < 0 ? featured.length : index }
  const list = [...games].sort((a, b) => order(a.game) - order(b.game) || a.game.localeCompare(b.game))
  const missing = featured.filter(game => !games.some(item => item.game === game))

  return <section className="today" aria-label="Retos de hoy">
    <label className="daily-meter">Hoy has completado {done} de {games.length}<progress value={done} max={games.length || 1} /></label>
    <ul className={'today-games' + (compact ? ' today-compact' : '')}>{(compact ? list.slice(0, 3) : list).map(item => {
      const [Icon, hue] = gameLook(item.game)
      const main = featured.includes(item.game)
      return <li key={item.game} className={main ? 'today-main' : undefined}><a href={'#diario/' + item.game} style={{ '--tone': hue } as React.CSSProperties}>
        {main && <Art title={gameName(item.game)} shape="cover" hue={hue} decorative />}
        <span className="card-icon"><Icon size={20} aria-hidden="true" /></span>
        <strong>{gameName(item.game)}</strong>
        <small>{item.state === 'done' ? <><Check size={14} aria-hidden="true" /> Completado{item.points !== null && ' · ' + item.points + ' pts'}</>
          : item.state === 'started' ? <><Clock3 size={14} aria-hidden="true" /> En curso{item.total ? ` · ${item.progress}/${item.total}` : ` · ${item.progress} intentos`}</>
          : <><Play size={14} aria-hidden="true" /> Pendiente</>}</small>
      </a></li>
    })}</ul>
    {!compact && missing.length > 0 && <p>Hoy no hay reto de {missing.map(gameName).join(', ')}.</p>}
    {!compact && missions.length > 0 && (['day', 'week'] as const).filter(period => missions.some(item => item.period === period)).map(period => <section className="panel" key={period}>
      <h2>{period === 'day' ? 'Misiones de hoy' : 'Misiones de la semana'}</h2>
      <MissionList missions={missions.filter(item => item.period === period)} />
    </section>)}
  </section>
}

export function MissionList({ missions }: { missions: Mission[] }) {
  return <ul className="missions">{missions.map(item => <li key={item.id}>
    <span>{item.done && <Check size={15} aria-label="Completada" />} {item.title}<small>{item.social ? ' · Con un amigo' : ' · Individual'}</small></span>
    <strong>{item.progress} / {item.goal}</strong><progress value={item.progress} max={item.goal} aria-label={item.title} />
  </li>)}</ul>
}
