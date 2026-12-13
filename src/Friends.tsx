import { Challenge } from './Challenges'
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from './supabase'

type Friend = { handle: string; state: 'friend' | 'sent' | 'received' | 'blocked' }
const labels = { friend: 'Amistad', sent: 'Solicitud enviada', received: 'Solicitud recibida', blocked: 'Bloqueado' }

export function Friends() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [results, setResults] = useState<string[]>()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    if (!supabase) return
    void supabase.rpc('ml_friends').then(({ data, error }) => {
      if (!active) return
      if (error) setMessage(error.message)
      else setFriends(data)
    })
    return () => { active = false }
  }, [revision])

  async function act(handle: string, operation: string) {
    if (!supabase || busy) return
    setBusy(true)
    const { error } = await supabase.rpc('ml_friend_action', { target_handle: handle, operation })
    setBusy(false)
    setMessage(error?.message ?? 'Cambio guardado.')
    if (!error) {
      setRevision(value => value + 1)
      setResults(undefined)
    }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || busy) return
    const prefix = new FormData(event.currentTarget).get('prefix')
    setBusy(true)
    const { data, error } = await supabase.rpc('ml_find_players', { prefix })
    setBusy(false)
    setMessage(error?.message ?? '')
    setResults(error ? undefined : (data as { handle: string }[]).map(item => item.handle))
  }

  if (!supabase) return <p>Configura Supabase para gestionar tus amistades.</p>

  return <section className="panel game-panel">
    <h2>Buscar jugadores</h2>
    <form onSubmit={search}><label>Nombre de usuario<input autoComplete="off" name="prefix" pattern="[A-Za-z0-9_]{3,24}" required /></label><button className="primary" disabled={busy}>Buscar</button></form>
    {results && (results.length ? <ul className="social-list">{results.map(handle => <li key={handle}><strong>{handle}</strong>{!friends.some(friend => friend.handle === handle) && <button disabled={busy} onClick={() => void act(handle, 'request')}>Enviar solicitud</button>}</li>)}</ul> : <p>No se encontraron jugadores.</p>)}
    <h2 className="friends-heading">Amistades y solicitudes</h2>
    {friends.length === 0 && <p>Todavía no hay amistades ni solicitudes.</p>}
    <ul className="social-list">{friends.map(({ handle, state }) => <li key={handle}>
      <div><strong>{state === 'friend' ? <a href={'#perfil/' + handle}>{handle}</a> : handle}</strong><small>{labels[state]}</small></div>
      {state === 'friend' && <Challenge handle={handle} />}
      {state === 'friend' && <a className="secondary" href={'#chat/' + handle}>Mensaje</a>}
      {state === 'received' && <button disabled={busy} onClick={() => void act(handle, 'accept')}>Aceptar</button>}
      {state !== 'blocked' && <button disabled={busy} onClick={() => void act(handle, 'remove')}>{state === 'received' ? 'Rechazar' : state === 'sent' ? 'Cancelar' : 'Eliminar'}</button>}
      <button disabled={busy} onClick={() => void act(handle, state === 'blocked' ? 'unblock' : 'block')}>{state === 'blocked' ? 'Desbloquear' : 'Bloquear'}</button>
    </li>)}</ul>
    <p role="status">{message}</p>
  </section>
}
