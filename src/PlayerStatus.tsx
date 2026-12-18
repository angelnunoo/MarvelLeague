import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { Trophy, UsersRound, Zap } from 'lucide-react'

export type PlayerSummary = { handle: string; points: number; completedToday: boolean; friends: number; displayName?: string; favoriteCharacter?: string | null }

export function PlayerStatus({ player }: { player: PlayerSummary }) {
  const [daily,setDaily] = useState<{total:number;done:number}>()
  const [streak,setStreak] = useState<number>()
  useEffect(()=>{
    let active=true
    if(!supabase) return
    void supabase.rpc('ml_profile',{target_handle:null}).then(({data,error})=>{
      if(active && !error && data) setStreak(data.streak)
    })
    void supabase.rpc('ml_daily_available').then(({data,error})=>{
      if(active && !error && Array.isArray(data)) {
        const modes=data.filter(row=>row.game!=='quiz')
        setDaily({total:1+modes.length,done:Number(player.completedToday)+modes.filter(row=>row.completed).length})
      }
    })
    return ()=>{active=false}
  },[player.completedToday])
  return <section className="daily-strip player-status" aria-label="Tu progreso">
    <strong>Hola, {player.handle}</strong>
    {streak!==undefined && <a href="#cuenta">Racha · {streak} días</a>}
    {daily && <label className="daily-meter">Hoy · {daily.done} de {daily.total}<progress value={daily.done} max={daily.total}/></label>}
    <a href="#clasificacion"><Trophy size={17} /> {player.points} pts este mes</a>
    <a href="#diario"><Zap size={17} /> {player.completedToday ? 'Quiz completado' : 'Quiz pendiente'}</a>
    <a href="#amigos"><UsersRound size={17} /> {player.friends} {player.friends === 1 ? 'amistad' : 'amistades'}</a>
  </section>
}
