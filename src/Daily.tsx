import { Verdict } from './Verdict'
import { useEffect, useState, type FormEvent } from 'react'
import { Archive, CalendarDays } from 'lucide-react'
import { supabase } from './supabase'
import { DailyGuesser } from './DailyGuesser'
import { ChallengeReport } from './ChallengeReport'
import { catalog } from './catalog'
import { Won } from './Rewards'
import { madridDay, type Question } from './engine'

type Snapshot = { day: string; total: number; index: number; prompt?: string; options?: string[]; score?: number; hits?: number; previousCorrect?: boolean; expires?: string | null }
type Available = { game: string; completed: boolean }

export function Daily({ initial }: { initial?: string }) {
  const [revision,setRevision] = useState(0)
  const [available, setAvailable] = useState<Available[]>([])
  const [game, setGame] = useState(initial ?? 'quiz')
  const [archive, setArchive] = useState(false)
  const [open, setOpen] = useState(!!initial)
  const [message, setMessage] = useState('')
  useEffect(() => {
    let active = true
    if (supabase) void supabase.rpc('ml_daily_available').then(({ data, error }) => {
      if (!active) return
      if (error) setMessage(error.message)
      else { setAvailable(data); setMessage('') }
    })
    return () => { active = false }
  }, [revision])

  const modes = [{ game: 'quiz', completed: false }, ...available]
  return <>
    <section className="panel game-panel">
      <div className="game-top"><div><p className="eyebrow">EUROPE / MADRID</p><h2>{archive ? 'Archivo de desafíos' : 'Elige un desafío'}</h2></div><button onClick={() => { setArchive(!archive); setOpen(false) }}>{archive ? <CalendarDays size={17} /> : <Archive size={17} />}{archive ? 'Volver al diario' : 'Archivo'}</button></div>
      <label className="game-difficulty">Minijuego<select value={game} onChange={event => { setGame(event.target.value); setOpen(false) }}>
        {modes.map(item => <option key={item.game} value={item.game}>{catalog.find(([id]) => id === item.game)?.[1] ?? item.game}{item.completed ? ' · completado' : ''}</option>)}
      </select></label>
      {!archive && !open && <button className="primary hint-button" onClick={() => setOpen(true)}>Abrir desafío</button>}
      {message && <p role="status">{message} <button onClick={()=>setRevision(n=>n+1)}>Reintentar</button></p>}
    </section>
    {archive ? <ArchiveRound key={game} game={game} /> : open && (game === 'guesser' ? <DailyGuesser /> : <DailyAttempt key={game} game={game} />)}
  </>
}

function DailyAttempt({ game }: { game: string }) {
  const [state, setState] = useState<Snapshot>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(true)
  const [now, setNow] = useState(() => Date.now())
  const [retry,setRetry] = useState(0)
  const quiz = game === 'quiz'
  useEffect(() => {
    let active = true
    if (!supabase) return
    void supabase.rpc(quiz ? 'ml_quiz_start' : 'ml_daily_mode', quiz ? {} : { game_id: game }).then(({ data, error }) => {
      if (!active) return
      setBusy(false)
      if (error) setMessage(error.message)
      else {setState(data as Snapshot); setMessage('')}
    })
    return () => { active = false }
  }, [game, quiz, retry])

  const end = state?.expires ? Date.parse(state.expires) : null
  useEffect(() => {
    if (!end || state?.score !== undefined) return
    const handle = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(handle)
  }, [end, state?.score])

  async function submit(answer: string | null) {
    if (!supabase || !state || busy) return
    setBusy(true)
    const request = { challenge_day: state.day, question_index: state.index, choice: answer }
    const { data, error } = await supabase.rpc(quiz ? 'ml_quiz_answer' : 'ml_daily_mode_answer', quiz ? request : { ...request, game_id: game })
    setBusy(false)
    if (error) setMessage(error.message)
    else { setState(data as Snapshot); setMessage('') }
  }

  return <section className="panel game-panel">
    {state?.score !== undefined ? <><h2>Diario completado · {state.score} puntos</h2>
      {state.hits !== undefined && <p>{state.hits} aciertos de {state.total}</p>}
      <Won points={state.score} hits={state.hits ?? 0} />
      <div className="account-actions"><a className="primary" href="#clasificacion">Comparar con amigos</a><a className="secondary" href="#amigos">Desafiar</a></div></> : state ? <>
      <div className="game-top"><p className="eyebrow">PREGUNTA {state.index + 1} / {state.total}</p>{end && <strong className="game-score">{Math.max(0, Math.ceil((end - now) / 1000))} s</strong>}</div>
      <progress className="round-progress" aria-label="Progreso del diario" value={state.index} max={state.total} />
      <h2>{state.prompt}</h2>
      {end && now >= end ? <button className="primary hint-button" disabled={busy} onClick={() => void submit(null)}>Ver resultado</button>
        : <div className="choices">{state.options?.map(option => <button key={option} disabled={busy} onClick={() => void submit(option)}>{option}</button>)}</div>}
      <ChallengeReport key={game + state.day + state.index} game={game} day={state.day} round={state.index} />
    </> : <h2>{!supabase ? 'Supabase sin configurar' : busy ? 'Abriendo el desafío…' : 'Diario no disponible'}</h2>}
    {message && <button disabled={busy} onClick={()=>{setBusy(true);setRetry(n=>n+1)}}>Recuperar partida</button>}
    <Verdict text={message || (state?.previousCorrect === undefined ? '' : state.previousCorrect ? '¡Correcto!' : 'Respuesta incorrecta.')} turn={state?.index} />
  </section>
}

function ArchiveRound({ game }: { game: string }) {
  const [selectedDay,setSelectedDay] = useState('')
  const [questions, setQuestions] = useState<Omit<Question,'answer'>[]>()
  const [index, setIndex] = useState(0)
  const [hits, setHits] = useState(0)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const round = questions?.[index]
  const yesterday = madridDay(new Date(Date.parse(madridDay(new Date())) - 86400000))

  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const from = String(new FormData(event.currentTarget).get('date'))
    if (game==='guesser') { setSelectedDay(from); return }
    setBusy(true)
    const { data, error } = await supabase.rpc('ml_daily_archive', { game_id: game, from_day: from })
    setBusy(false)
    setSelectedDay(from)
    setQuestions(data ?? undefined)
    setHits(0)
    setIndex(0)
    setMessage(error?.message ?? (data ? '' : 'No hay un desafío guardado para esa fecha.'))
  }

  if (game==='guesser' && selectedDay) return <>
    <button className="secondary hint-button" onClick={()=>setSelectedDay('')}>Cambiar fecha</button>
    <DailyGuesser key={selectedDay} archiveDay={selectedDay}/>
  </>
  return <section className="panel game-panel">
    <h3>Practicar un desafío anterior</h3>
    <p>Archivo sin puntos ni XP. Solo se admiten fechas anteriores a hoy en Madrid.</p>
    <form className="game-form" onSubmit={load}><label>Fecha<input type="date" name="date" max={yesterday} required /></label><button className="primary" disabled={busy}>Buscar fecha</button></form>
    {round && <><p className="eyebrow">{selectedDay} · RONDA {index + 1} / {questions?.length}</p><h2>{round.prompt}</h2><div className="choices">{round.options.map(option => <button key={option} disabled={busy} onClick={async () => {
      if (!supabase || busy) return
      setBusy(true)
      const {data,error} = await supabase.rpc('ml_archive_check',{game_id:game,from_day:selectedDay,question_index:index,choice:option})
      setBusy(false)
      if (error) {setMessage(error.message);return}
      setHits(hits + Number(data===true))
      setMessage(data ? '✓ Acierto' : '× Respuesta incorrecta')
      setIndex(index + 1)
    }}>{option}</button>)}</div></>}
    {questions && !round && <h2>Práctica del archivo · {hits} aciertos</h2>}
    <p role="status">{message}</p>
  </section>

}
