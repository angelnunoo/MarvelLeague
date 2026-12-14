import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'

export function ChallengeReport({ game, day, round }: { game: string; day: string; round: number }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const reason = new FormData(event.currentTarget).get('reason')
    setBusy(true)
    const { error } = await supabase.rpc('ml_report_challenge', { game_id: game, report_day: day, round_index: round, reason })
    setBusy(false)
    setMessage(error?.message ?? 'Reporte recibido.')
  }
  return <details>
    <summary>Reportar pregunta</summary>
    <form onSubmit={submit}>
      <label>Motivo<textarea name="reason" minLength={4} maxLength={500} required /></label>
      <button disabled={busy}>Enviar reporte</button>
    </form>
    <p role="status">{message}</p>
  </details>
}

