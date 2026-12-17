import { useEffect, useState } from 'react'
import { Swords } from 'lucide-react'
import { supabase } from './supabase'

type Invite = { id: string; rival: string; incoming: boolean; asynchronous: boolean; expires: string; room: string | null; status: string }

export function Challenge({ handle }: { handle: string }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function send(asyncMode: boolean) {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.rpc('ml_challenge', { target_handle: handle, is_async: asyncMode })
    setBusy(false)
    setMessage(error?.message ?? 'Desafío enviado. Caduca en 24 h.')
    if (!error) {
      setOpen(false)
      window.dispatchEvent(new Event('duels'))
    }
  }
  return <div className="challenge">
    <button className="primary" aria-expanded={open} onClick={() => setOpen(!open)}><Swords size={18}/> Desafiar</button>
    {open && <div className="duel-options">
      <strong>Contra {handle} · 5 rondas</strong>
      <button disabled={busy} onClick={() => void send(false)}>Directo · 90 s por ronda</button>
      <button disabled={busy} onClick={() => void send(true)}>Asíncrono · 24 h por ronda</button>
    </div>}
    {message && <small role="status">{message}</small>}
  </div>
}

export function Challenges({ home }: { home: boolean }) {
  const [items, setItems] = useState<Invite[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const client = supabase
    if (!client) return
    let version = 0
    function refresh() {
      const request = ++version
      void client?.rpc('ml_challenges').then(result => {
        if (request !== version) return
        setError(result.error?.message ?? '')
        if (!result.error) setItems(result.data)
      })
    }
    refresh()
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('duels', refresh)
    window.addEventListener('online', refresh)
    return () => {
      version++
      window.clearInterval(timer)
      window.removeEventListener('duels', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])
  async function reply(invitation: string, participate: boolean) {
    if (!supabase || busy) return
    setBusy(true)
    const { data, error: issue } = await supabase.rpc('ml_reply_challenge', { invitation, participate })
    setBusy(false)
    if (issue) setError(issue.message)
    else if (data) location.hash = 'salas/' + data
    else window.dispatchEvent(new Event('duels'))
  }
  const rows = items?.filter(item => !home || item.status !== 'finished')
  if (home && !rows?.length && !error) return null
  return <section className="panel game-panel arena">
    <p className="eyebrow"><Swords size={18}/> DUELOS AMISTOSOS</p>
    <h2>Desafíos 1 contra 1</h2>
    {error ? <p role="alert">{error}</p> : !rows ? <p>Cargando desafíos…</p> : !rows.length && <p>Elige una amistad y pulsa Desafiar para jugar.</p>}
    <ul className="social-list">{rows?.map(item => <li key={item.id}>
      <div><strong>{item.rival}</strong><small>{item.asynchronous ? 'Asíncrono' : 'Directo'} · {item.room ?
        item.status === 'finished' ? 'Finalizado' : item.status === 'playing' ? 'En juego' : 'Preparación'
        : (item.incoming ? 'Recibido' : 'Enviado') + ' · Caduca ' + new Date(item.expires).toLocaleString('es-ES')}</small></div>
      {item.room ? <a className="primary" href={'#salas/' + item.room}>{item.status === 'finished' ? 'Resultado' : 'Entrar'}</a> : <>
        {item.incoming && <button className="primary" disabled={busy} onClick={() => void reply(item.id,true)}>Aceptar</button>}
        <button disabled={busy} onClick={() => void reply(item.id,false)}>{item.incoming ? 'Rechazar' : 'Cancelar'}</button>
      </>}
    </li>)}</ul>
  </section>
}
