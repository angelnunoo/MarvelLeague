import { useState, type FormEvent } from 'react'
import { CircleHelp, RotateCcw } from 'lucide-react'
import { acceptsEmojiAnswer, emojiRounds } from './content/emoji'
import type { Difficulty } from './content/catalogue'

export function Emoji({ seed, difficulty, reset, watched }: { seed: string; difficulty: Difficulty; reset: () => void; watched?: ReadonlySet<string> }) {
  const [rounds] = useState(() => emojiRounds(seed, difficulty, watched))
  const [index, setIndex] = useState(0)
  const [points, setPoints] = useState(0)
  const [hits, setHits] = useState(0)
  const [hint, setHint] = useState(false)
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState('')
  const [written, setWritten] = useState(difficulty === 'Difícil' || difficulty === 'Experto')
  const round = rounds[index]

  function answer(value: string) {
    if (!value.trim()) return
    if (acceptsEmojiAnswer(round, value)) {
      setPoints(points + (hint ? 140 : 200))
      setHits(hits + 1)
      setFeedback(`¡Correcto! ${round.answer}.`)
    } else setFeedback(`La respuesta era ${round.answer}.`)
    setIndex(index + 1)
    setHint(false)
    setText('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    answer(text)
  }

  if (!rounds.length) return <section className="panel game-panel"><h2>Faltan obras vistas</h2><p>Marca más películas o series para abrir cinco rondas de Emoji en esta dificultad.</p></section>

  return <section className="panel game-panel">
    {round ? <>
      <div className="game-top"><div><p className="eyebrow">{round.category} · {index + 1} / {rounds.length}</p><h2>Descifra los emojis</h2></div>
        <strong className="game-score">{points} pts de práctica</strong></div>
      <progress className="round-progress" aria-label="Progreso de Emoji" value={index} max={rounds.length} />
      <div className="emoji-panel">{round.symbols.join(' ')}</div>
      <label className="game-toggle"><input type="checkbox" checked={written} onChange={event => setWritten(event.target.checked)} /> Escribir la respuesta</label>
      {written ? <form className="game-form" onSubmit={submit}><label>Tu respuesta<input value={text} onChange={event => setText(event.target.value)} required /></label><button className="primary">Responder</button></form>
        : <div className="choices">{round.options.map(choice => <button key={choice} onClick={() => answer(choice)}>{choice}</button>)}</div>}
      {hint ? <p>{round.hint}</p> : <button className="hint-button" onClick={() => setHint(true)}><CircleHelp size={17} /> Mostrar pista · 60 pts</button>}
    </> : <>
      <h2>Partida terminada · {hits} aciertos</h2><p>{points} pts de práctica</p>
      <ol className="social-list">{rounds.map(item => <li key={item.answer}><div>
        <strong>{item.symbols.join(' ')} · {item.answer}</strong><small>{item.hint} Obra asociada: {item.work}.</small>
      </div></li>)}</ol>
      <button onClick={reset}><RotateCcw size={16} /> Volver a jugar</button>
    </>}
    <p role="status">{feedback}</p>
  </section>
}
