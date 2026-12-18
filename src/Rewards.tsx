import { useEffect, useState } from 'react'
import { Award } from 'lucide-react'
import { supabase } from './supabase'
import { cosmetics, rewardName, type Reward } from './rewardNames'
import { MissionList, type Mission } from './Today'
import { Art } from './art'

export type Milestone = { code: Reward; title: string; goal: number; progress: number }
export type RewardsState = { daily: number; weekly: number; earned: string[]; fresh?: string[]; missions?: Mission[]; milestones?: Milestone[] }

export function Collection({ rewards, banner, busy, choose }: { rewards: RewardsState; banner: string | null; busy: boolean; choose: (code: string | null) => void }) {
  return <>
    {rewards.milestones && <section className="panel"><h3>Portadas, títulos y marcos</h3>
      <ul className="collection">{rewards.milestones.map(item => {
        const owned = rewards.earned.includes(item.code)
        return <li key={item.code} className={owned ? undefined : 'locked'}>
          <Art title={cosmetics[item.code].badge} shape="cover" decorative />
          <strong>{cosmetics[item.code].badge}</strong>
          <small>Título «{cosmetics[item.code].title}» · Marco {cosmetics[item.code].frame}</small>
          {owned ? <button disabled={busy} aria-pressed={banner === item.code} onClick={() => choose(banner === item.code ? null : item.code)}>
            {banner === item.code ? 'Quitar portada' : 'Usar portada'}</button>
            : <small>{item.title} · {item.progress}/{item.goal}</small>}
        </li>
      })}</ul>
    </section>}
    {rewards.missions && <section className="panel"><h3>Misiones</h3><MissionList missions={rewards.missions} /></section>}
    <section className="panel"><h3>Historial de recompensas</h3>
      <ul className="profile-tags">{rewards.earned.slice(0, 16).map(code => <li key={code}><Award size={14} aria-hidden="true" /> {rewardName(code)}</li>)}</ul>
      {!rewards.earned.length && <p>Completa un diario para desbloquear tu primera recompensa.</p>}
    </section>
  </>
}

/** Resumen de lo ganado al cerrar una partida competitiva. El servidor concede cada recompensa una sola vez. */
export function Won({ points, hits }: { points: number; hits: number }) {
  const [fresh, setFresh] = useState<string[]>([])
  useEffect(() => {
    let active = true
    if (supabase) void supabase.rpc('ml_rewards').then(({ data }) => { if (active && Array.isArray(data?.fresh)) setFresh(data.fresh) })
    return () => { active = false }
  }, [])
  return <div className="won" role="status">
    <p><strong>+{points} pts de temporada</strong> · <strong>+{50 + 10 * hits} XP</strong></p>
    {fresh.length > 0 && <ul className="profile-tags" aria-label="Nuevas recompensas">{fresh.map(code => <li key={code}><Award size={14} aria-hidden="true" /> {rewardName(code)}</li>)}</ul>}
    <a className="secondary" href="#cuenta">Ver mi perfil</a>
  </div>
}
