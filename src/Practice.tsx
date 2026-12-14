import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react'
import type { GameId } from './catalog'
import { films } from './films'
import { Connections } from './Connections'
import { Guesser } from './Guesser'
import { Emoji } from './Emoji'
import { TeamPuzzle } from './TeamPuzzle'
import { WhoAmI } from './WhoAmI'
import { SpoilerSettings, savedWatched } from './SpoilerSettings'
import { ContentRound } from './ContentRound'
import { contentGames } from './content/trivia'
import { difficulties, type Difficulty } from './content/catalogue'
import { gradeWord, normalizeWord, questions, randomFrom, shuffle, words } from './engine'

export function Practice({ game }: { game: GameId }) {
  const [seed, setSeed] = useState(() => crypto.randomUUID())
  const reset = () => setSeed(crypto.randomUUID())
  const [difficulty, setDifficulty] = useState<Difficulty>('Media')
  const [spoilerFilter, setSpoilerFilter] = useState(false)
  const [watched, setWatched] = useState(savedWatched)
  const settings = { seed, difficulty, reset, watched: spoilerFilter ? new Set(watched) : undefined }
  const key = seed + difficulty
  const usesDifficulty = game === 'guesser' || game === 'emoji' || game === 'quiz' || game === 'grid' || game === 'draft' || game === 'who-am-i' || contentGames.has(game)
  return <>
    {usesDifficulty && <div className="practice-bar">
      <label className="game-difficulty">Dificultad<select value={difficulty} onChange={event => {
        setDifficulty(event.target.value as Difficulty)
        reset()
      }}>{difficulties.map(option => <option key={option}>{option}</option>)}</select></label>
      {(game === 'guesser' || game === 'emoji' || game === 'quiz') && <SpoilerSettings enabled={spoilerFilter} watched={watched} toggle={value => { setSpoilerFilter(value); reset() }} update={value => { setWatched(value); reset() }} />}
    </div>}
    {game === 'guesser' ? <Guesser key={key} {...settings} />
      : game === 'emoji' ? <Emoji key={key} {...settings} />
      : game === 'grid' || game === 'draft' ? <TeamPuzzle key={key} game={game} {...settings} />
      : game === 'who-am-i' ? <WhoAmI key={key} {...settings} />
      : game === 'quiz' || contentGames.has(game) ? <ContentRound key={key} game={game} {...settings} />
      : game === 'connections' ? <section className="panel game-panel"><Connections key={key} reset={reset} /></section>
      : <Round key={key} game={game} seed={seed} reset={reset} />}
  </>
}

function Round({ game, seed, reset }: { game: GameId; seed: string; reset: () => void }) {
  const random = useMemo(() => randomFrom(seed), [seed])
  const [rounds] = useState(() => questions(game, randomFrom(seed)))
  const [timeline, setTimeline] = useState(() => shuffle(films, random).slice(0, 8))
  const [deck] = useState(() => shuffle(shuffle(films, random).slice(0, 8).flatMap(([title, date]) => [
    { title, value: title }, { title, value: new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date)) },
  ]), random))
  const [word] = useState(() => words[Math.floor(randomFrom(seed)() * words.length)])
  const [guesses, setGuesses] = useState<string[]>([])
  const [entry, setEntry] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const [hits, setHits] = useState(0)
  const [done, setDone] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [expires] = useState(() => Date.now() + 60000)
  const [seconds, setSeconds] = useState(60)

  useEffect(() => {
    if (game !== 'speedrun' || done) return
    const handle = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expires - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0) setDone(true)
    }, 100)
    return () => clearInterval(handle)
  }, [game, done, expires])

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
    if (game === 'speedrun' && Date.now() >= expires) {
      setDone(true)
      return
    }
    const correct = value === rounds[index].answer
    setFeedback(correct ? '¡Correcto!' : `Respuesta correcta: ${rounds[index].answer}.`)
    if (correct) setHits(hits + 1)
    if (index + 1 === rounds.length || (game === 'survival' && !correct)) setDone(true)
    else setIndex(index + 1)
  }

  return <section className="panel game-panel">
    {game === 'timeline' ? <>
      <h2>Orden de estreno</h2><p>Ordena del estreno más antiguo al más reciente. Fechas de EE. UU.</p>
      <ol className="timeline">{timeline.map(([film], position) => <li key={film}><span>{film}</span><button aria-label={`Subir ${film}`} disabled={done || position === 0} onClick={() => move(position, -1)}><ArrowUp size={16} /></button><button aria-label={`Bajar ${film}`} disabled={done || position === 7} onClick={() => move(position, 1)}><ArrowDown size={16} /></button></li>)}</ol>
      {!done && <button className="primary" onClick={() => {
        const correct = timeline.every((film, position) => position === 0 || film[1] > timeline[position - 1][1])
        setFeedback(correct ? '¡Orden correcto!' : 'Todavía hay películas fuera de orden.')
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
      <h2>Encuentra ocho parejas</h2><p>Relaciona cada película con su fecha de estreno en EE. UU.</p>
      <div className="memory-grid">{deck.map((card, position) => {
        const visible = selected.includes(position) || matched.includes(position)
        return <button key={position} className={matched.includes(position) ? 'matched' : ''} disabled={matched.includes(position)} onClick={() => flip(position)} aria-label={visible ? card.value : `Carta ${position + 1}`}>{visible ? card.value : '✦'}</button>
      })}</div>
    </> : done ? <h2>Partida terminada · {hits} aciertos</h2> : <>
      <p className="eyebrow">{game === 'speedrun' ? `${seconds} s · ` : ''}RONDA {index + 1} / {rounds.length}</p>
      <h2>{rounds[index].prompt}</h2>
      <div className="choices">{rounds[index].options.map(option => <button key={option} onClick={() => answer(option)}>{option}</button>)}</div>
    </>}
    <p role="status">{feedback}</p>
    {done && <button onClick={reset}><RotateCcw size={16} /> Volver a jugar</button>}
  </section>
}
