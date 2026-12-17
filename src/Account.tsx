import { useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { PlayerSummary } from './PlayerStatus'

export function Account({ session, recovery, finishRecovery, player, onJoin }: { session: Session | null; recovery: boolean; finishRecovery: () => void; player: PlayerSummary | null; onJoin: () => void }) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || pending) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    const redirectTo = location.origin + '/'
    setPending(true)
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        finishRecovery()
        setMessage('Contraseña actualizada.')
      } else if (session) {
        const { error } = await supabase.rpc('ml_join', { invite: form.get('invite'), handle: form.get('handle') })
        if (error) throw error
        onJoin()
        setMessage('Invitación aceptada. Ya puedes abrir el diario.')
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
        if (error) throw error
        setMessage(data.session ? 'Sesión iniciada.' : 'Revisa tu correo para confirmar el registro.')
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
        if (error) throw error
        setMessage('Si existe una cuenta con ese correo, recibirás un enlace de recuperación.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        setMessage('')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'La operación no se pudo completar.')
    } finally { setPending(false) }
  }
  const client = supabase
  if (!client) return <section className="panel"><h2>Cuenta</h2><p>Configura las variables públicas de Supabase para conectar tu cuenta.</p></section>
  return <section className="panel game-panel">
    <h2>{recovery ? 'Cambiar contraseña' : session ? player?.handle ?? 'Acceso a la liga' : { login: 'Iniciar sesión', register: 'Crear cuenta', reset: 'Recuperar contraseña' }[mode]}</h2>
    {!session && !recovery && mode !== 'reset' && <p className="account-guide">¿Tienes una invitación? Crea tu cuenta, confirma el correo y vuelve aquí para elegir tu nombre y activar el código.</p>}
    {session && player && !recovery && <div className="account-actions">
      <a className="primary" href="#juego/guesser">Jugar a Guesser</a>
      <a className="secondary" href="#juego/emoji">Jugar a Emoji</a>
      <a className="secondary" href="#amigos">Buscar amigos</a>
    </div>}
    {(!session || recovery || !player) && <form onSubmit={submit}>
      {!session && !recovery && <label>Correo electrónico<input name="email" type="email" required autoComplete="email" /></label>}
      {(recovery || (!session && mode !== 'reset')) && <label>Contraseña<input name="password" type="password" required minLength={mode === 'register' || recovery ? 8 : undefined} autoComplete={recovery || mode === 'register' ? 'new-password' : 'current-password'} /></label>}
      {session && !recovery && <>
        <label>Nombre de usuario<input name="handle" required pattern="[A-Za-z0-9_]{3,24}" autoComplete="username" /></label>
        <label>Código de invitación<input name="invite" autoComplete="off" type="password" required maxLength={100} /></label>
      </>}
      <button className="primary" disabled={pending}>{recovery ? 'Actualizar' : session ? 'Activar invitación' : mode === 'reset' ? 'Enviar enlace' : 'Continuar'}</button>
    </form>}
    <div className="account-actions">
      {session && !recovery && <button onClick={async () => {
        const { error } = await client.auth.signOut()
        setMessage(error?.message ?? '')
      }}>Cerrar sesión</button>}
      {!session && !recovery && <>
        {mode !== 'login' && <button onClick={() => { setMessage(''); setMode('login') }}>Iniciar sesión</button>}
        {mode !== 'register' && <button onClick={() => { setMessage(''); setMode('register') }}>Crear cuenta</button>}
        {import.meta.env.VITE_GOOGLE_ENABLED === 'true' && mode === 'login' && <button onClick={async () => { const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/' } }); if (error) setMessage(error.message) }}>Continuar con Google</button>}
        {mode !== 'reset' && <button onClick={() => { setMessage(''); setMode('reset') }}>He olvidado mi contraseña</button>}
      </>}
    </div>
    <p role="status">{message}</p>
  </section>
}
