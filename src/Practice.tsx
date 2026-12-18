import { spanishTitle } from './content/titles'
import { Verdict } from './Verdict'
import { readPractice, savePractice } from './practiceSave'
import { memoryDeck } from './content/memory'
import { timelineRound } from './content/sequences'
import { StoryRound } from './StoryRound'
import { shared } from './content/bank'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react'
import type { GameId } from './catalog'
import { Connections } from './Connections'
import { Guesser } from './Guesser'
import { Emoji } from './Emoji'
import { TeamPuzzle } from './TeamPuzzle'
import { WhoAmI } from './WhoAmI'
import { savedWatched } from './SpoilerSettings'
import { getScope, need, scopedCharacters, setScope } from './content/scope'
import { dailySeed } from './content/daily'
import { ScopeGuard } from './ScopeGuard'
import { ContentRound } from './ContentRound'
import { contentGames } from './content/trivia'
import { difficulties, type Difficulty } from './content/catalogue'
import { gradeWord, normalizeWord, questions, randomFrom, words } from './engine'

export function Practice({ game }: { game: GameId }) {
  const [saved] = useState(()=>readPractice(game))
  const [seed, setSeed] = useState(() => saved?.seed ?? dailySeed(game))
  const reset = () => { savePractice(game,null); setSeed(crypto.randomUUID()) }
  const [difficulty, setDifficulty] = useState<Difficulty>(saved?.difficulty ?? 'Media')
  const [watched] = useState(() => new Set(savedWatched()))
  setScope(watched)
  const settings = { seed, difficulty, reset, watched: watched.size ? watched : undefined }
  const key = seed + difficulty
  const usesDifficulty = game === 'guesser' || game === 'emoji' || game === 'quiz' || game === 'grid' || game === 'draft' || game === 'who-am-i' || contentGames.has(game)
  return <>
    <p className="scope-note">
      <span>{seed === dailySeed(game) ? 'Partida del día: mañana cambia.' : 'Partida extra.'} {watched.size ? `Basada en tus ${watched.size} obras vistas.` : 'Usa todo el catálogo.'}</span>
      <a href="#mis-peliculas">{watched.size ? 'Cambiar mis películas' : 'Elegir mis películas'}</a>
    </p>
    {usesDifficulty && <div className="practice-bar">
      <label className="game-difficulty">Dificultad<select value={difficulty} onChange={event => {
        setDifficulty(event.target.value as Difficulty)
        reset()
      }}>{difficulties.map(option => <option key={option}>{option}</option>)}</select></label>
    </div>}
    <ScopeGuard key={key}>{shared(game) ? <StoryRound key={key} game={game} {...settings} />
      : game === 'guesser' ? <Guesser key={key} {...settings} />
      : game === 'emoji' ? <Emoji key={key} {...settings} />
      : game === 'grid' || game === 'draft' ? <TeamPuzzle key={key} game={game} {...settings} />
      : game === 'who-am-i' ? <WhoAmI key={key} {...settings} />
      : contentGames.has(game) ? <ContentRound key={key} game={game} {...settings} />
      : game === 'connections' ? <section className="panel game-panel"><Connections key={key} seed={seed} reset={reset} /></section>
      : <Round key={key} game={game} seed={seed} reset={reset} />}</ScopeGuard>
  </>
}

// Con obras marcadas, Wordle solo pide nombres de personajes ya presentados.
function scopedWords() {
  if (!getScope()) return words
  const names = new Set(scopedCharacters().flatMap(item => (item.name + ' ' + item.alias).split(/[\s-]+/).map(normalizeWord)))
  return need(words.filter(word => names.has(word)), 1)
}

function Round({ game, seed, reset }: { game: GameId; seed: string; reset: () => void }) {
  const [rounds] = useState(() => ['timeline', 'wordle', 'memory'].includes(game) ? [] : questions(game, randomFrom(seed)))
  const [chronology] = useState(() => game === 'timeline' ? timelineRound(seed) : { release: false, work: '', order: [], start: [] })
  const [timeline, setTimeline] = useState<string[]>(() => chronology.start)
  const [{ cast, deck }] = useState(() => game === 'memory' ? memoryDeck(seed) : { cast: false, deck: [] })
  const [word] = useState(() => {
    if (game !== 'wordle') return ''
    const pool = scopedWords()
    return pool[Math.floor(randomFrom(seed)() * pool.length)]
  })
  const [guesses, setGuesses] = useState<string[]>([])
  const [entry, setEntry] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const [hits, setHits] = useState(0)
  const [done, setDone] = useState(false)
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (selected.length !== 2) return
    const handle = window.setTimeout(() => setSelected([]), 900)
    return () => clearTimeout(handle)
  }, [selected])

  function submitWord(event: FormEvent) {
    event.preventDefault()
    const value = normalizeWord(entry)
    if (value.length !== word.length || !/^[A-Z]+$/.test(value) || guesses.includes(value)) {
      setFeedback('Escribe un nombre nuevo con el número de letras indicado.')
      return
    }
    setGuesses([...guesses, value])
    setEntry('')
    setFeedback(value === word ? '¡Acertaste!' : guesses.length === 5 ? `La respuesta era ${word}.` : '')
    if (value === word || guesses.length === 5) setDone(true)
  }

  function move(position: number, direction: number) {
    const next = [...timeline]
    const item = next.splice(position, 1)[0]
    next.splice(position + direction, 0, item)
    setTimeline(next)
  }

  function flip(position: number) {
    if (selected.length >= 2 || selected.includes(position) || matched.includes(position)) return
    const next = [...selected, position]
    setSelected(next)
    if (next.length === 2 && deck[next[0]].title === deck[position].title) {
      setMatched([...matched, ...next])
      setSelected([])
      if (matched.length === 14) {
        setDone(true)
        setFeedback('¡Has encontrado las ocho parejas!')
      }
    }
  }

  function answer(value: string) {
    const correct = value === rounds[index].answer
    setFeedback(correct ? '¡Correcto!' : `Respuesta correcta: ${rounds[index].answer}.`)
    if (correct) setHits(hits + 1)
    if (index + 1 === rounds.length) setDone(true)
    else setIndex(index + 1)
  }

  return <section className="panel game-panel">
    {game === 'timeline' ? <>
      <h2>{chronology.release ? 'Orden de estreno' : spanishTitle(chronology.work)}</h2><p>{chronology.release ? 'Ordena del estreno más antiguo al más reciente. Fechas de EE. UU.' : 'Ordena los sucesos tal como se ven en la película.'}</p>
      <ol className="timeline">{timeline.map((item, position) => <li key={item}><span>{item}</span><button aria-label={`Subir ${item}`} disabled={done || position === 0} onClick={() => move(position, -1)}><ArrowUp size={16} /></button><button aria-label={`Bajar ${item}`} disabled={done || position === timeline.length - 1} onClick={() => move(position, 1)}><ArrowDown size={16} /></button></li>)}</ol>
      {!done && <button className="primary" onClick={() => {
        const correct = timeline.every((item, position) => item === chronology.order[position])
        setFeedback(correct ? '¡Orden correcto!' : 'Todavía hay elementos fuera de orden.')
        setDone(correct)
      }}>Comprobar orden</button>}
    </> : game === 'wordle' ? <>
      <h2>Nombre de {word.length} letras</h2><p>Incluye alias o apellidos. Tienes seis intentos.</p>
      <div className="word-grid">{Array.from({ length: 6 }, (_, row) => <div key={row}>{Array.from({ length: word.length }, (_, column) => {
        const grade = guesses[row] ? gradeWord(guesses[row], word)[column] : ''
        return <span key={column} className={grade} aria-label={grade ? `${guesses[row][column]}: ${{ exact: 'posición correcta', partial: 'otra posición', miss: 'ausente' }[grade]}` : 'Vacío'}>{guesses[row]?.[column]}</span>
      })}</div>)}</div>
      {!done && <form onSubmit={submitWord}><label>Tu intento<input value={entry} onChange={event => setEntry(event.target.value)} autoComplete="off" /></label><button className="primary">Comprobar</button></form>}
    </> : game === 'memory' ? <>
      <h2>Encuentra ocho parejas</h2><p>{cast ? 'Relaciona cada personaje con quien lo interpreta.' : 'Relaciona cada película con su fecha de estreno en EE. UU.'}</p>
      <div className="memory-grid">{deck.map((card, position) => {
        const visible = selected.includes(position) || matched.includes(position)
        return <button key={position} className={matched.includes(position) ? 'matched' : ''} disabled={matched.includes(position)} onClick={() => flip(position)} aria-label={visible ? card.value : `Carta ${position + 1}`}>{visible ? card.value : '✦'}</button>
      })}</div>
    </> : done ? <h2>Partida terminada · {hits} aciertos</h2> : <>
      <p className="eyebrow">RONDA {index + 1} / {rounds.length}</p>
      <h2>{rounds[index].prompt}</h2>
      <div className="choices">{rounds[index].options.map(option => <button key={option} onClick={() => answer(option)}>{option}</button>)}</div>
    </>}
    <Verdict text={feedback} turn={index + guesses.length} />
    {done && <button onClick={reset}><RotateCcw size={16} /> Volver a jugar</button>}
  </section>
}
