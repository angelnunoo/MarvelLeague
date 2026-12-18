import { Verdict } from './Verdict'
import { useState, type FormEvent } from 'react'
import { characterPool, identify, type Difficulty } from './content/catalogue'
import { randomFrom } from './engine'
import { inScope, need } from './content/scope'
import { guesserScore } from './Guesser'

export function WhoAmI({ seed, difficulty, reset }: { seed: string; difficulty: Difficulty; reset: () => void }) {
  const preferred = characterPool(difficulty).filter(item => inScope(item.debut))
  const pool = need(preferred.length >= 3 ? preferred : characterPool('Experto').filter(item => inScope(item.debut)), 3)
  const target = pool[Math.floor(randomFrom(seed)() * pool.length)]
  const levels = [
    `Debuté en la fase ${target.phase}.`,
    `Mi especie se describe como ${target.species.toLowerCase()}.`,
    `Entre mis habilidades se incluye ${target.skills[0].toLowerCase()}.`,
    `Mi debut fue en ${target.year}.`,
    `Me interpretó ${target.actor} en mi debut.`,
    `Mi primera aparición fue en ${target.debut}.`,
  ]
  const [revealed, setRevealed] = useState(1)
  const [misses, setMisses] = useState(0)
  const [text, setText] = useState('')
  const [won, setWon] = useState(false)
  const [feedback, setFeedback] = useState('')
  const done = won || misses === 6

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    const correct = identify(pool, text)?.id === target.id
    setWon(correct)
    setText('')
    if (correct) setFeedback(`¡Acertaste! El personaje era ${target.name}.`)
    else {
      setMisses(misses + 1)
      setRevealed(Math.min(levels.length, revealed + 1))
      setFeedback(misses === 5 ? `La respuesta era ${target.name}.` : 'Prueba con otro personaje.')
    }
  }

  return <section className="panel game-panel">
    <div className="game-top"><h2>Identidad oculta</h2><strong className="game-score">{done && !won ? 0 : guesserScore(misses, revealed - 1)} pts de práctica</strong></div>
    <ol className="game-hints">{levels.slice(0, revealed).map(level => <li key={level}>{level}</li>)}</ol>
    {!done ? <>
      <form className="game-form" onSubmit={submit}><label>Personaje o alias<input value={text} onChange={event => setText(event.target.value)} required /></label><button className="primary">Responder</button></form>
      {revealed < levels.length && <button className="hint-button" onClick={() => setRevealed(revealed + 1)}>Mostrar siguiente pista</button>}
    </> : <button onClick={reset}>Jugar de nuevo</button>}
    <Verdict text={feedback} />
  </section>
}
