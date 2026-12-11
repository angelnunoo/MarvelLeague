import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { supabase } from './supabase'

type Message = { id: number; own: boolean; body: string; sent_at: string; read_at: string | null }

export function useInbox(playerId: string | undefined) {
  const [unread, setUnread] = useState<{ handle: string; pending: number }[]>([])
  useEffect(() => {
    if (!supabase || !playerId) return
    const client = supabase
    let active = true
    const refresh = () => { void client.rpc('ml_inbox').then(({ data, error }) => { if (active && !error) setUnread(data) }) }
    refresh()
    const stream = client.channel('inbox:' + playerId)
      .on('postgres_changes', { schema: 'public', table: 'ml_messages', event: '*', filter: 'recipient=eq.' + playerId }, refresh)
      .subscribe()
    const timer = window.setInterval(refresh, 15000)
    return () => { active = false; window.clearInterval(timer); void client.removeChannel(stream) }
  }, [playerId])
  return playerId ? unread : []
}

export function Chat({ handle, playerId }: { handle: string; playerId: string }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState(false)
  const [more, setMore] = useState(true)

  const load = useCallback(async (before?: number) => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('ml_chat', { partner: handle, before_id: before ?? null })
    if (error) {
      if (error.code === '42501') setMessages([])
      setStatus(error.message)
      return
    }
    const page = data as Message[]
    if (before || page.length < 50) setMore(page.length === 50)
    setMessages(previous => {
      const byId = new Map([...previous, ...page].map(message => [message.id, message]))
      return [...byId.values()].sort((first, second) => first.id - second.id)
    })
  }, [handle])

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const refresh = () => { void load() }
    refresh()
    const stream = client.channel('chat:' + handle)
      .on('postgres_changes', { schema: 'public', table: 'ml_messages', event: '*', filter: 'recipient=eq.' + playerId }, refresh)
      .on('postgres_changes', { schema: 'public', table: 'ml_messages', event: '*', filter: 'sender=eq.' + playerId }, refresh)
      .subscribe()
    const timer = window.setInterval(refresh, 10000)
    return () => { window.clearInterval(timer); void client.removeChannel(stream) }
  }, [handle, playerId, load])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || pending || !draft.trim()) return
    setPending(true)
    const { error } = await supabase.rpc('ml_message', { partner: handle, message_body: draft })
    setPending(false)
    if (error) { setStatus(error.message); return }
    setDraft('')
    setStatus('')
    await load()
  }

  return <section className="panel game-panel">
    <div className="game-top"><p className="eyebrow"><MessageCircle size={16} /> CONVERSACIÓN PRIVADA</p><h2>{handle}</h2></div>
    {more && messages.length >= 50 && <button onClick={() => void load(messages[0].id)}>Cargar anteriores</button>}
    {messages.length === 0 && !status && <p>Todavía no hay mensajes.</p>}
    <ul className="chat-log" aria-label="Mensajes">{messages.map(message => <li key={message.id} className={message.own ? 'own' : ''}>
      <strong>{message.own ? 'Tú' : handle}</strong><p>{message.body}</p><small>{new Date(message.sent_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}{message.own && message.read_at ? ' · Leído' : ''}</small>
    </li>)}</ul>
    <form className="game-form" onSubmit={send}><label>Mensaje<input value={draft} onChange={event => setDraft(event.target.value)} maxLength={1000} required /></label><button className="primary" disabled={pending}><Send size={17} /> Enviar</button></form>
    <p role="status">{status}</p>
  </section>
}
