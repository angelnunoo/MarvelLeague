import { useEffect, useState } from 'react'

type InstallPrompt = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }

export function Install() {
  const [prompt, setPrompt] = useState<InstallPrompt>()
  useEffect(() => {
    const capture = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt) }
    const clear = () => setPrompt(undefined)
    addEventListener('beforeinstallprompt', capture)
    addEventListener('appinstalled', clear)
    return () => { removeEventListener('beforeinstallprompt', capture); removeEventListener('appinstalled', clear) }
  }, [])
  if (!prompt) return null
  return <button onClick={async () => { setPrompt(undefined); await prompt.prompt() }}>Instalar aplicación</button>
}
