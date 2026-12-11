import { useEffect, useState, type FormEvent } from 'react'
import { CircleHelp } from 'lucide-react'
import { supabase } from './supabase'
import { normalizeAnswer } from './content/catalogue'
import { Comparison, type ComparisonRow } from './Guesser'

type State = { day: string; hints: number; finished: boolean; points: number; rows: ComparisonRow[]
  clues: string[]; options: { id: string; name: string; alias: string }[] | null }

export function DailyGuesser() {
  const [state, setState] = useState<State>()
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let active = true
    if (supabase) void supabase.rpc('ml_guesser_daily').then(({ data, error }) => {
      if (!active) return
      if (error) setMessage(error.message)
      else setState(data)
    })
    return () => { active = false }
  }, [])

  async function send(action: 'guess' | 'hint', id: string) {
    if (!supabase || !state || pending) return
    setPending(true)
    const { data, error } = await supabase.rpc('ml_guesser_daily', {
      action, expected_day: state.day, expected_attempts: state.rows.length, character_id: id,
    })
    setPending(false)
    if (error) { setMessage(error.message); return }
    setState(data)
    if (action === 'guess') setText('')
    setMessage(data.finished ? '¡Has acertado el personaje del día!' : action === 'guess' ? 'Intento registrado.' : 'Pista desbloqueada.')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const candidate = state?.options?.find(item => [item.name, item.alias].some(name => normalizeAnswer(name) === normalizeAnswer(text)))
    if (!candidate) { setMessage('Selecciona un personaje nuevo del catálogo.'); return }
    void send('guess', candidate.id)
  }

  return <section className="panel game-panel game-wide">
    <div className="game-top"><div><p className="eyebrow">MODO COMPETITIVO</p><h2>{state?.finished ? 'Guesser completado' : 'Personaje del día'}</h2></div>
      {state && <strong className="game-score">{state.points} pts</strong>}</div>
    {state && !state.finished && <><form className="game-form" onSubmit={submit}>
      <label>Personaje o alias<input value={text} onChange={event => setText(event.target.value)} list="daily-guess-options" required autoComplete="off" /></label>
      <datalist id="daily-guess-options">{state.options?.map(option => <option key={option.id} value={option.name}>{option.alias}</option>)}</datalist>
      <button className="primary" disabled={pending}>Comparar</button></form>
      {state.hints < 2 && <button className="hint-button" disabled={pending} onClick={() => void send('hint', String(state.hints))}><CircleHelp size={17} /> Usar pista · 120 pts</button>}</>}
    {state && state.clues.length > 0 && <ol className="game-hints">{state.clues.map(clue => <li key={clue}>{clue}</li>)}</ol>}
    <p role="status">{message || (!state && 'Abriendo el desafío…')}</p>
    {state && <Comparison rows={state.rows} />}
  </section>
}
