import { createClient, type Session } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const callbackUrl = new URL(window.location.href)
const fragment = new URLSearchParams(callbackUrl.hash.slice(1))
const query = callbackUrl.searchParams
export function hasAuthFragment(hash: string) {
  const parameters = new URLSearchParams(hash.slice(1))
  return ['access_token', 'error', 'error_code', 'error_description'].some(name => parameters.has(name))
}
const callbackValue = (name: string) => fragment.get(name) ?? query.get(name)
const callbackError = callbackValue('error_code')
const callbackFailed = Boolean(callbackError || callbackValue('error') || callbackValue('error_description'))
export const isAuthCallback = callbackFailed || Boolean(callbackValue('access_token') || query.has('code'))
const recoveryCallback = callbackValue('type') === 'recovery'

export const supabase = url && key ? createClient(url, key) : null

export async function finishAuthCallback() {
  let session: Session | null = null
  let failureCode = callbackError
  try {
    if (supabase) {
      const { error } = await supabase.auth.initialize()
      failureCode ??= error?.code ?? null
      if (!error && !callbackFailed) {
        const { data } = await supabase.auth.getSession()
        const callbackToken = callbackValue('access_token')
        const exchangedCode = query.has('code') && !new URL(window.location.href).searchParams.has('code')
        if (exchangedCode || (callbackToken && data.session?.access_token === callbackToken)) session = data.session
      }
    }
  } catch {
    failureCode ??= 'callback_failed'
  }
  if (!session && import.meta.env.DEV) {
    const code = failureCode && /^[a-z0-9_]{1,60}$/i.test(failureCode) ? failureCode : 'callback_failed'
    console.info('Supabase Auth', { operation: 'callback', code })
  }
  for (const name of ['code', 'flow_id', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token',
    'provider_token', 'provider_refresh_token', 'expires_at', 'expires_in', 'token_type', 'type']) {
    callbackUrl.searchParams.delete(name)
  }
  callbackUrl.hash = 'cuenta'
  history.replaceState(history.state, '', callbackUrl)
  return {
    recoveryUser: recoveryCallback ? session?.user.id : undefined,
    message: session
      ? recoveryCallback ? '' : 'El enlace se confirmó. Ya puedes acceder a tu cuenta.'
      : failureCode === 'otp_expired'
        ? 'El enlace ha caducado o ya se ha usado. Solicita uno nuevo desde Mi cuenta.'
        : 'No se pudo validar el enlace de acceso. Solicita uno nuevo desde Mi cuenta.',
  }
}
