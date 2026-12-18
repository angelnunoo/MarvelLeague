import { Verdict } from './Verdict'
import { readPractice, savePractice, PersonalBest } from './practiceSave'
import { useEffect, useState, type FormEvent } from 'react'
import { CircleHelp, RotateCcw } from 'lucide-react'
import { acceptsEmojiAnswer, emojiRounds } from './content/emoji'
import type { Difficulty } from './content/catalogue'
import { Art } from './art'

export function Emoji({ seed, difficulty, reset, watched }: { seed: string; difficulty: Difficulty; reset: () => void; watched?: ReadonlySet<string> }) {
  const [rounds] = useState(() => emojiRounds(seed, difficulty, watched))
  const [saved] = useState(()=>readPractice('emoji'))
  const [scores,setScores] = useState(saved?.scores ?? [])
  const [hint, setHint] = useState(saved?.hint ?? false)
  const index = scores.length
  const hits = scores.filter(Boolean).length
  const points = scores.reduce((sum,n)=>sum+n,0)
  const filtered = !!watched
  useEffect(()=>{
    savePractice('emoji',index===rounds.length ? null : {seed,difficulty,filtered,scores,hint})
  },[seed,difficulty,filtered,scores,hint,index,rounds.length])
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState('')
  const written = difficulty === 'Difícil' || difficulty === 'Experto'
  const round = rounds[index]

  function answer(value: string) {
    if (!round || !value.trim()) return
    setScores([...scores,acceptsEmojiAnswer(round,value) ? (hint ? 140 : 200) : 0])
    if (acceptsEmojiAnswer(round, value)) {
      setFeedback(`¡Correcto! ${round.answer}.`)
    } else setFeedback(`La respuesta era ${round.answer}.`)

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
      {written || round.options.length < 2 ? <form className="game-form" onSubmit={submit}><label>Tu respuesta<input value={text} onChange={event => setText(event.target.value)} required /></label><button className="primary">Responder</button></form>
        : <div className="choices">{round.options.map(choice => <button key={choice} onClick={() => answer(choice)}>{choice}</button>)}</div>}
      {hint ? <p>{round.hint}</p> : <button className="hint-button" onClick={() => setHint(true)}><CircleHelp size={17} /> Mostrar pista · 60 pts</button>}
    </> : <>
      <h2>Partida terminada · {hits} aciertos</h2><p>{points} pts de práctica</p>
      <p><PersonalBest game="emoji" difficulty={difficulty} score={points} /></p>
      <ol className="social-list">{rounds.map(item => <li key={item.answer}><Art title={item.answer} shape="portrait" decorative /><div>
        <strong>{item.symbols.join(' ')} · {item.answer}</strong><small>{item.hint} Obra asociada: {item.work}.</small>
      </div></li>)}</ol>
      <button onClick={reset}><RotateCcw size={16} /> Volver a jugar</button>
    </>}
    <Verdict text={feedback} turn={index} />
  </section>
}
