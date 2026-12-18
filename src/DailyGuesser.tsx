import { useEffect, useState, type FormEvent } from 'react'
import { CircleHelp } from 'lucide-react'
import { supabase } from './supabase'
import { namesOf, normalizeAnswer } from './content/catalogue'
import { Comparison, type ComparisonRow } from './Guesser'
import { ChallengeReport } from './ChallengeReport'
import { Won } from './Rewards'
import { Art } from './art'

type State = { day: string; hints: number; finished: boolean; surrendered?: boolean; points: number; rows: ComparisonRow[]
  clues: string[]; options: { id: string; name: string; alias: string }[] | null }

export function DailyGuesser({archiveDay}:{archiveDay?:string}) {
  const [revision,setRevision] = useState(0)
  const [state, setState] = useState<State>()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let active = true
    if (supabase) void (archiveDay ? supabase.rpc('ml_guesser_archive',{from_day:archiveDay}) : supabase.rpc('ml_guesser_daily')).then(({ data, error }) => {
      if (!active) return
      if (error) setMessage(error.message)
      else { setState(data); setMessage(data ? '' : 'No hay reto guardado para esta fecha.') }
    })
    return () => { active = false }
  }, [revision,archiveDay])

  async function send(action: 'guess' | 'hint' | 'give-up', id: string | null) {
    if (!supabase || !state || pending) return
    setPending(true)
    const { data, error } = await (archiveDay ? supabase.rpc('ml_guesser_archive',{
      from_day:archiveDay,
      tried:[...state.rows.map(row=>row.id).reverse(),...(action==='guess'?[id]:[])],
      clue_count:state.hints+Number(action==='hint')
    }) : supabase.rpc('ml_guesser_daily', {
      action, expected_day: state.day, expected_attempts: state.rows.length, character_id: id,
    }))
    setPending(false)
    if (error) { setMessage(error.message); return }
    setState(data)
    if (action === 'guess') setText('')
    setMessage(data.surrendered ? 'Partida cerrada con 0 puntos.' : data.finished ? '¡Has acertado el personaje del día!' : action === 'guess' ? 'Intento registrado.' : 'Pista desbloqueada.')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const query = normalizeAnswer(text)
    const options = state?.options ?? []
    const aliases = options.filter(item => normalizeAnswer(item.alias) === query)
    const candidate = options.find(item => normalizeAnswer(item.name) === query) ?? (aliases.length === 1 ? aliases[0] : undefined)
    if (!candidate) { setMessage('Selecciona un personaje nuevo del catálogo.'); return }
    void send('guess', candidate.id)
  }

  return <section className="panel game-panel game-wide">
    <div className="game-top"><div><p className="eyebrow">MODO COMPETITIVO</p><h2>{state?.surrendered ? 'Guesser cerrado' : state?.finished ? 'Guesser completado' : 'Personaje del día'}</h2></div>
      {state && <strong className="game-score">{state.points} pts</strong>}</div>
    {state && !state.finished && <><form className="game-form" onSubmit={submit}>
      <label>Personaje o alias<input value={text} onChange={event => setText(event.target.value)} list="daily-guess-options" required autoComplete="off" /></label>
      <datalist id="daily-guess-options">{state.options?.map(option => <option key={option.id} value={option.name}>{namesOf(option).slice(1).join(" · ")}</option>)}</datalist>
      <button className="primary" disabled={pending}>Comparar</button></form>
      <div className="friends-actions">
        {state.hints < 2 && <button className="hint-button" disabled={pending} onClick={() => void send('hint', String(state.hints))}><CircleHelp size={17} /> Usar pista · 120 pts</button>}
        <button className="hint-button" disabled={pending} onClick={() => void send('give-up', null)}>Terminar con 0 puntos</button>
      </div>
    </>}
    {state && state.clues.length > 0 && <ol className="game-hints">{state.clues.map(clue => <li key={clue}>{clue}</li>)}</ol>}
    <p role="status">{message || (!state && 'Abriendo el desafío…')}</p>
    {!state && message && <button onClick={()=>{setMessage('');setRevision(n=>n+1)}}>Reintentar</button>}
    {state?.finished && archiveDay && <button onClick={()=>setRevision(n=>n+1)}>Repetir práctica</button>}
    {state?.finished && !state.surrendered && state.rows[0] && <figure className="reveal"><Art id={state.rows[0].id} title={state.rows[0].name} shape="portrait" decorative /><figcaption>{state.rows[0].name}</figcaption></figure>}
    {state?.finished && !state.surrendered && !archiveDay && <Won points={state.points} hits={1} />}
    {state?.finished && !archiveDay && <div className="account-actions"><a className="primary" href="#clasificacion">Comparar con amigos</a><a className="secondary" href="#amigos">Desafiar</a></div>}
    {state && <Comparison rows={state.rows} />}
    {state && <ChallengeReport key={state.day} game="guesser" day={state.day} round={0} />}
  </section>
}
