import { useEffect, useRef, useState, type FormEvent } from 'react'
import { isAuthError, type Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { PlayerSummary } from './PlayerStatus'

const emailCooldownKey = 'marvelleague:auth-email-retry'
const emailCooldownMs = 60_000
const recoveryMessage = 'Si corresponde enviar una recuperación, recibirás un enlace. Revisa también el correo no deseado.'

export function Account({ session, recovery, finishRecovery, player, profileLoading, profileError, refreshPlayer }: {
  session: Session | null
  recovery: boolean
  finishRecovery: () => void
  player: PlayerSummary | null
  profileLoading: boolean
  profileError?: string
  refreshPlayer: (openEditor?: boolean) => void
}) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login')
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const inFlight = useRef(false)
  const [showPassword, setShowPassword] = useState(false)
  const [sendAfter, setSendAfter] = useState(() => Number(sessionStorage.getItem(emailCooldownKey)) || 0)
  const emailForm = !session && !recovery && mode === 'reset'
  useEffect(() => {
    if (!sendAfter) return
    const timer = window.setTimeout(() => setSendAfter(0), Math.max(0, sendAfter - Date.now()))
    return () => window.clearTimeout(timer)
  }, [sendAfter])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || inFlight.current) return
    if (emailForm && Number(sessionStorage.getItem(emailCooldownKey)) > Date.now()) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const redirectTo = location.origin + '/'
    inFlight.current = true
    if (emailForm) {
      const deadline = Date.now() + emailCooldownMs
      sessionStorage.setItem(emailCooldownKey, String(deadline))
      setSendAfter(deadline)
    }
    setPending(true)
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        finishRecovery()
        setMessage('Contraseña actualizada.')
      } else if (session || mode === 'register') {
        const handle = String(form.get('handle') ?? '').trim()
        if (!session) {
          const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })
          if (error) throw error
          if (!data.session) { setMessage('Te hemos enviado un correo. Confirma la cuenta, inicia sesión y elige tu nombre de usuario.'); return }
        }
        const membership = await supabase.rpc('ml_join_open', { handle })
        if (membership.error) {
          setMessage(membership.error.code === '23505' ? 'Ese nombre de usuario ya está en uso.' : membership.error.message)
          return
        }
        refreshPlayer(true)
        setMessage(session ? 'Ya estás en la liga. Completa tu perfil.' : 'Cuenta creada. Completa tu perfil.')
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
        if (error) throw error
        setMessage(recoveryMessage)
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        setMessage('')
      }
    } catch (error) {
      if (emailForm) {
        if (import.meta.env.DEV && isAuthError(error)) {
          const code = error.code && /^[a-z0-9_]{1,60}$/i.test(error.code) ? error.code : 'unknown'
          console.info('Supabase Auth', { operation: mode, status: error.status, code })
        }
        const code = isAuthError(error) ? error.code : undefined
        setMessage(code === 'user_not_found' ? recoveryMessage : code === 'over_email_send_rate_limit'
          ? 'Se alcanzó el límite de recuperación. Espera antes de solicitar otro enlace.'
          : 'No se pudo procesar la recuperación por correo. Inténtalo más tarde o contacta con la administración del grupo.')
      } else if (isAuthError(error) && error.code === 'email_not_confirmed') {
        setMessage('Confirma tu correo con el enlace que te enviamos antes de iniciar sesión.')
      } else if (isAuthError(error) && error.code === 'user_already_exists') {
        setMode('login')
        setMessage('Ese correo ya tiene cuenta. Inicia sesión con su contraseña.')
      } else if (isAuthError(error) && error.code === 'invalid_credentials') {
        setMessage('El correo o la contraseña no son correctos.')
      } else {
        setMessage(error instanceof Error ? error.message : 'La operación no se pudo completar.')
      }
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }
  const client = supabase
  if (!client) return <section className="panel"><h2>Cuenta</h2><p>Configura las variables públicas de Supabase para conectar tu cuenta.</p></section>
  const waitingForProfile = session && !recovery && (profileLoading || profileError)
  return <section className="panel game-panel">
    <h2>{recovery ? 'Cambiar contraseña' : session ? player?.handle ?? 'Acceso a la liga' : { login: 'Iniciar sesión', register: 'Crear cuenta', reset: 'Recuperar contraseña' }[mode]}</h2>
    {session && !recovery && profileLoading && <p role="status">Cargando perfil…</p>}
    {session && !recovery && profileError && <>
      <p role="alert">No se pudo cargar el perfil. {profileError}</p>
      <button onClick={() => refreshPlayer()}>Reintentar</button>
    </>}
    {!waitingForProfile && (!session || recovery || !player) && <form onSubmit={submit}>
      {!session && !recovery && <label>Correo electrónico<input name="email" type="email" required autoComplete="email" /></label>}
      {(recovery || (!session && (mode === 'login' || mode === 'register'))) && <label>{recovery ? 'Nueva contraseña' : 'Contraseña'}<input name="password" type={showPassword ? 'text' : 'password'} required minLength={mode === 'register' || recovery ? 8 : undefined} autoComplete={recovery || mode === 'register' ? 'new-password' : 'current-password'} /></label>}
      {(recovery || (!session && mode !== 'reset')) && <label className="game-toggle"><input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} />Mostrar contraseña</label>}
      {!recovery && (session || mode === 'register') && <>
        <label>Nombre de usuario<input name="handle" required pattern="[A-Za-z0-9_]{3,24}" autoComplete="username" /></label>
      </>}
      <button className="primary" disabled={pending || (emailForm && sendAfter > 0)}>{recovery ? 'Actualizar' : session ? 'Entrar en la liga' : mode === 'reset' ? 'Enviar enlace' : mode === 'register' ? 'Registrar cuenta' : 'Continuar'}</button>
      {emailForm && sendAfter > 0 && <p>Espera un minuto antes de solicitar otro correo.</p>}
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
