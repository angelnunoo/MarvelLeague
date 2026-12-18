import { Verdict } from './Verdict'
import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { GameId } from './catalog'
import type { Difficulty } from './content/catalogue'
import { contentRounds } from './content/trivia'
import { quizRounds } from './content/quiz'
import type { Question } from './engine'

export function ContentRound({ game, seed, difficulty, reset, watched }: {
  game: GameId; seed: string; difficulty: Difficulty; reset: () => void; watched?: ReadonlySet<string>
}) {
  const [rounds] = useState<(Question & { explanation?: string; works?: string[] })[]>(() =>
    game === 'quiz' ? quizRounds(seed, difficulty, watched) : contentRounds(game, seed, difficulty))
  const [index, setIndex] = useState(0)
  const [hits, setHits] = useState(0)
  const [feedback, setFeedback] = useState('')
  const round = rounds[index]
  if (!rounds.length && game === 'quiz') return <section className="panel game-panel">
    <h2>Faltan obras vistas</h2><p>Marca suficientes obras para abrir diez preguntas compatibles de Quiz.</p>
  </section>
  return <section className="panel game-panel">
    {round ? <>
      <div className="game-top"><p className="eyebrow">RONDA {index + 1} / {rounds.length}</p><strong className="game-score">{hits} aciertos</strong></div>
      <progress className="round-progress" aria-label="Progreso de la partida" value={index} max={rounds.length} />
      <h2>{round.prompt}</h2>
      <div className="choices">{round.options.map(option => <button key={option} onClick={() => {
        if (option === round.answer) setHits(hits + 1)
        setFeedback(option === round.answer ? '¡Correcto!' : game === 'quiz' ? 'Respuesta incorrecta.' : `Respuesta correcta: ${round.answer}.`)
        setIndex(index + 1)
      }}>{option}</button>)}</div>
    </> : <>
      <h2>Partida terminada · {hits} aciertos</h2>
      {game === 'quiz' && <ol className="social-list">{rounds.map(item => <li key={item.prompt}><div>
        <strong>{item.answer}</strong><small>{item.explanation} · {item.works?.join(', ')}</small>
      </div></li>)}</ol>}
      <button onClick={reset}><RotateCcw size={16} /> Volver a jugar</button>
    </>}
    <Verdict text={feedback} turn={index} />
  </section>
}
