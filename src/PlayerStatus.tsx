import { Trophy, UsersRound, Zap } from 'lucide-react'

export type PlayerSummary = { handle: string; points: number; completedToday: boolean; friends: number }

export function PlayerStatus({ player }: { player: PlayerSummary }) {
  return <section className="daily-strip player-status" aria-label="Tu progreso">
    <strong>Hola, {player.handle}</strong>
    <a href="#clasificacion"><Trophy size={17} /> {player.points} pts este mes</a>
    <a href="#diario"><Zap size={17} /> {player.completedToday ? 'Quiz completado' : 'Quiz pendiente'}</a>
    <a href="#amigos"><UsersRound size={17} /> {player.friends} {player.friends === 1 ? 'amistad' : 'amistades'}</a>
  </section>
}
