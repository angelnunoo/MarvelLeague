import { useEffect, useState } from 'react'
import { Award, CalendarCheck } from 'lucide-react'
import { supabase } from './supabase'
const display: Record<string, string> = { 'first-game': 'Primera partida', century: 'Cien aciertos', veteran: 'Veterano', 'streak-seven': 'Racha de siete días' }

type RewardsState = { daily: number; weekly: number; earned: string[] }

export function Rewards() {
  const [rewards, setRewards] = useState<RewardsState>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    if (supabase) void supabase.rpc('ml_rewards').then(({ data, error: issue }) => {
      if (!active) return
      if (issue) setError(issue.message)
      else setRewards(data)
    })
    return () => { active = false }
  }, [])

  if (!rewards) return <section className="panel"><h3>Misiones y logros</h3><p role="status">{error || 'Cargando…'}</p></section>
  return <section className="panel profile-history">
    <h3>Misiones y logros</h3>
    <ul><li><span><CalendarCheck size={16} aria-hidden="true" /> Juega dos desafíos hoy</span><strong>{Math.min(2,rewards.daily)} / 2</strong></li>
      <li><span><CalendarCheck size={16} aria-hidden="true" /> Juega cinco desafíos esta semana</span><strong>{Math.min(5,rewards.weekly)} / 5</strong></li></ul>
    <ul className="profile-tags">{rewards.earned.slice(0,12).map(code => {
      const [type, date] = code.split(':')
      return <li key={code}><Award size={14} aria-hidden="true" /> {display[type] ?? (type === 'mission-daily' ? 'Misión diaria' : 'Misión semanal')}{date && ' · ' + date}</li>
    })}</ul>
  </section>
}
