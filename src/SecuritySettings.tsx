import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'

export function SecuritySettings({ showAdmin }: { showAdmin: boolean }) {
  const [factor, setFactor] = useState<{ id: string; uri?: string; secret?: string }>()
  const [message, setMessage] = useState('')
  const [invite, setInvite] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(operation: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try { await operation() }
    catch (error) { setMessage(error instanceof Error ? error.message : 'La operación no se pudo completar.') }
    finally { setBusy(false) }
  }

  async function prepare() {
    if (!supabase) return
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors()
    if (listError) throw listError
    const existing = factors.totp.find(item => item.status === 'verified')
    if (existing) { setFactor({ id: existing.id }); return }
    for (const incomplete of factors.all.filter(item => item.factor_type === 'totp' && item.status === 'unverified')) {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: incomplete.id })
      if (error) throw error
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'MarvelLeague' })
    if (error) throw error
    setFactor({ id: data.id, uri: data.totp.uri, secret: data.totp.secret })
  }

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code'))
    void run(async () => {
      if (!supabase || !factor) return
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code })
      if (error) throw error
      setMessage('Sesión verificada con MFA.')
      setFactor(undefined)
    })
  }

  return <section className="panel game-panel">
    <h2>Seguridad de la cuenta</h2>
    {!factor && <button disabled={busy} onClick={() => void run(prepare)}>Configurar o verificar MFA</button>}
    {factor && <>
      {factor.secret && <p>Añade este código a tu aplicación de autenticación: <code>{factor.secret}</code>{factor.uri && <> · <a href={factor.uri}>Abrir autenticador</a></>}</p>}
      <form onSubmit={verify}><label>Código de seis dígitos<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label><button disabled={busy} className="primary">Verificar código</button></form>
    </>}
    {showAdmin && supabase && <div className="account-actions"><button disabled={busy} onClick={() => void run(async () => {
      const { data, error } = await supabase!.rpc('ml_create_invite')
      if (error) throw error
      setInvite(data)
    })}>Emitir invitación de administrador</button></div>}
    {invite && <p>Código de un solo uso: <code className="break-all">{invite}</code></p>}
    <p role="status">{message}</p>
  </section>
}
