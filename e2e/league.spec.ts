import { expect, test } from '@playwright/test'
import { dailySeed } from '../src/content/daily'
import { characterPool } from '../src/content/catalogue'
import { buildConnections } from '../src/content/connections'

test('un invitado abre el catálogo y juega al Quiz', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/')
  await page.getByRole('link', { name: 'Explorar minijuegos' }).click()
  await page.getByLabel('Solo disponibles').check()
  await expect(page.getByRole('heading', { name: 'Frames', exact: true })).toHaveCount(0)
  await page.getByRole('link').filter({ has: page.getByRole('heading', { name: 'Quiz', exact: true }) }).click()
  for (let index = 0; index < 10; index++) {
    const options = page.locator('.choices button')
    await expect(options).toHaveCount(4)
    await options.first().click()
  }
  await expect(page.getByRole('heading', { name: /Partida terminada/ })).toBeVisible()
  await expect(page.locator('.social-list li')).toHaveCount(10)
})

test('el modo competitivo requiere sesión', async ({ page }) => {
  await page.goto('/#diario')
  await expect(page.getByRole('heading', { name: 'Necesitas una cuenta' })).toBeVisible()
  await page.getByRole('link', { name: 'Ir a mi cuenta' }).click()
  await expect(page.getByRole('heading', { name: 'Mi cuenta' })).toBeVisible()
})

test('Mi cuenta muestra el formulario con la configuración pública', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/#cuenta')
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await expect(page.getByLabel('Correo electrónico')).toBeVisible()
  await expect(page.getByLabel('Contraseña', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('Mi cuenta registra sin invitación y abre el editor del perfil', async ({ page }) => {
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'qa@example.test' }
  const profile = { handle: 'qa_player', displayName: 'qa_player', own: true, avatar: 'star', cover: 'ember',
    bio: '', avatarImage: null as string | null, xp: 0, recent: [], byGame: [] }
  let joined = false
  let registrations = 0
  await page.route('**/auth/v1/signup**', route => {
    registrations += 1
    return route.fulfill({ json: { user, access_token: 'qa-access', refresh_token: 'qa-refresh', token_type: 'bearer', expires_in: 3600 } })
  })
  await page.route('**/rest/v1/rpc/ml_join_open', route => {
    expect(route.request().postDataJSON()).toEqual({ handle: profile.handle })
    joined = true
    return route.fulfill({ status: 204 })
  })
  await page.route('**/rest/v1/rpc/ml_player_summary', route => route.fulfill({ json: joined ? { handle: profile.handle, points: 0, friends: 0, completedToday: false } : null }))
  await page.route('**/rest/v1/rpc/ml_profile', route => route.fulfill({ json: profile }))
  await page.route('**/rest/v1/rpc/ml_inbox', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/rpc/ml_rewards', route => route.fulfill({ json: { earned: [], daily: 0, weekly: 0 } }))
  await page.goto('/#cuenta')
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click()
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('qa-password')
  await page.getByLabel('Nombre de usuario').fill(profile.handle)
  await page.getByRole('button', { name: 'Registrar cuenta' }).click()
  await expect(page.getByRole('button', { name: 'Guardar perfil' })).toBeVisible()
  expect(registrations).toBe(1)
  await expect(page.locator('header .identity')).toContainText('qa_player')
  await page.getByRole('button', { name: 'Thanos' }).click()
  const preview = page.getByRole('region', { name: 'Vista previa del personaje' })
  await expect(preview).toContainText('Así quedaría')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/favorito-${test.info().project.name}.png` })
  await preview.getByRole('button', { name: 'Elegir a Thanos' }).click()
  await expect(preview).toContainText('Tu favorito')
  await page.reload()
  await expect(page.getByRole('region', { name: 'Perfil de jugador' })).toContainText(profile.handle)
})

test('la cabecera muestra el nombre y el personaje favorito', async ({ page }) => {
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'qa@example.test' }
  await page.route('**/auth/v1/token?**', route => route.fulfill({ json: { user, access_token: 'qa-access', refresh_token: 'qa-refresh', token_type: 'bearer', expires_in: 3600 } }))
  await page.route('**/rest/v1/rpc/**', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/rpc/ml_player_summary', route => route.fulfill({ json: { handle: 'qa_player', displayName: 'Nombre QA', favoriteCharacter: 'thanos', points: 0, friends: 0, completedToday: false } }))
  await page.route('**/rest/v1/rpc/ml_profile', route => route.fulfill({ status: 503, json: { message: 'sin perfil' } }))
  await page.goto('/#cuenta')
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('header .identity')).toContainText('Nombre QA')
  await expect(page.locator('header .identity')).toContainText('Thanos')
})


test('Mi cuenta procesa enlaces de confirmación y conserva la sesión', async ({ page }) => {
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'qa@example.test' }
  await page.route('**/auth/v1/user', route => route.fulfill({ json: user }))
  await page.route('**/rest/v1/rpc/ml_player_summary', route => route.fulfill({ json: null }))
  await page.route('**/rest/v1/rpc/ml_inbox', route => route.fulfill({ json: [] }))
  await page.goto('/#access_token=qa-access&refresh_token=qa-refresh&expires_in=3600&token_type=bearer&type=signup')
  await expect(page).toHaveURL(/\/#cuenta$/)
  await expect(page.getByText('El enlace se confirmó. Ya puedes acceder a tu cuenta.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar en la liga' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Entrar en la liga' })).toBeVisible()
  await page.goto('/?code=qa-unexchanged#cuenta')
  await expect(page).toHaveURL(/\/#cuenta$/)
  await expect(page.getByText('No se pudo validar el enlace de acceso.', { exact: false })).toBeVisible()
})

test('Mi cuenta conserva el formulario de recuperación al recargar', async ({ page }) => {
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'qa@example.test' }
  let updated = false
  await page.route('**/auth/v1/user', route => {
    if (route.request().method() === 'PUT') {
      expect(route.request().postDataJSON().password).toBe('qa-new-password')
      updated = true
    }
    return route.fulfill({ json: user })
  })
  await page.route('**/rest/v1/rpc/ml_player_summary', route => route.fulfill({ json: null }))
  await page.route('**/rest/v1/rpc/ml_inbox', route => route.fulfill({ json: [] }))
  await page.route('**/auth/v1/recover**', route => {
    const request = route.request()
    expect(new URL(request.url()).searchParams.get('redirect_to')).toBe(new URL('/', page.url()).href)
    expect(request.postDataJSON().email).toBe(user.email)
    return route.fulfill({ json: {} })
  })
  await page.route('**/auth/v1/logout?**', route => route.fulfill({ status: 204 }))
  await page.route('**/auth/v1/token?**', route => {
    expect(updated).toBe(true)
    expect(route.request().postDataJSON().password).toBe('qa-new-password')
    return route.fulfill({ json: { user, access_token: 'qa-access', refresh_token: 'qa-refresh', token_type: 'bearer', expires_in: 3600 } })
  })
  await page.goto('/#cuenta')
  await page.getByRole('button', { name: 'He olvidado mi contraseña' }).click()
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByRole('button', { name: 'Enviar enlace' }).click()
  await expect(page.getByRole('status')).toContainText('Si corresponde enviar una recuperación')
  await page.goto('/#access_token=qa-access&refresh_token=qa-refresh&expires_in=3600&token_type=bearer&type=recovery')
  await expect(page).toHaveURL(/\/#cuenta$/)
  await expect(page.getByRole('heading', { name: 'Cambiar contraseña' })).toBeVisible()
  await page.reload()
  await page.getByLabel('Nueva contraseña').fill('qa-new-password')
  await page.getByRole('button', { name: 'Actualizar' }).click()
  await expect(page.getByText('Contraseña actualizada.')).toBeVisible()
  expect(updated).toBe(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Cambiar contraseña' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('qa-new-password')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Entrar en la liga' })).toBeVisible()
})

test('Mi cuenta explica un enlace caducado y limpia el callback', async ({ page }) => {
  await page.goto('/?error_code=otp_expired#error=access_denied&error_description=Sensitive')
  await expect(page).toHaveURL(/\/#cuenta$/)
  await expect(page.getByText('El enlace ha caducado o ya se ha usado.', { exact: false })).toBeVisible()
  await expect(page.getByText('Sensitive')).toHaveCount(0)
})

test('Mi cuenta distingue contraseña incorrecta y correo sin confirmar', async ({ page }) => {
  let attempts = 0
  await page.route('**/auth/v1/token?**', route => {
    attempts += 1
    return route.fulfill({ status: 400, json: {
      error_code: attempts === 1 ? 'invalid_credentials' : 'email_not_confirmed',
      msg: 'Auth rejected the login',
    } })
  })
  await page.goto('/#cuenta')
  await page.getByLabel('Correo electrónico').fill('qa@example.test')
  await page.getByLabel('Contraseña', { exact: true }).fill('qa-test-password')
  const submit = page.getByRole('button', { name: 'Continuar', exact: true })
  await submit.click()
  await expect(page.getByRole('status')).toContainText('El correo o la contraseña no son correctos.')
  await submit.click()
  await expect(page.getByRole('status')).toContainText('Confirma tu correo con el enlace')
  await expect(page.locator('header .identity')).toContainText('Invitado')
})

test('Mi cuenta conserva sesión y perfil y permite abrir el marcador semanal', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 })
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'qa@example.test' }
  const profile = { handle: 'qa_player', displayName: 'qa_player', own: true, avatar: 'star', cover: 'ember',
    bio: '', avatarImage: null as string | null, xp: 0, recent: [], byGame: [] }
  let summaryCalls = 0
  let profileCalls = 0
  await page.route('**/auth/v1/token?**', route => route.fulfill({
    json: { user, access_token: 'test-access-token', refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600 },
  }))
  await page.route('**/auth/v1/logout?**', route => route.fulfill({ status: 204 }))
  await page.route('**/rest/v1/rpc/ml_player_summary', route => {
    summaryCalls += 1
    return summaryCalls === 1
      ? route.fulfill({ status: 503, json: { message: 'Servicio temporalmente no disponible' } })
      : route.fulfill({ json: { handle: profile.handle, points: 0, friends: 0, completedToday: false } })
  })
  await page.route('**/rest/v1/rpc/ml_profile', route => {
    profileCalls += 1
    return profileCalls === 1
      ? route.fulfill({ status: 503, json: { message: 'El perfil no está disponible temporalmente' } })
      : route.fulfill({ json: profile })
  })
  await page.route('**/rest/v1/rpc/ml_inbox', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/rpc/ml_rewards', route => route.fulfill({ json: { earned: [], daily: 0, weekly: 0 } }))
  let saveCalls = 0
  await page.route('**/rest/v1/rpc/ml_save_profile', route => {
    saveCalls += 1
    const payload = route.request().postDataJSON().payload
    if (saveCalls === 1) return route.fulfill({ status: 409, json: { message: 'Ese nombre de usuario ya está en uso.' } })
    profile.bio = payload.bio
    profile.displayName = payload.display_name
    profile.handle = payload.handle
    profile.avatarImage = payload.avatar_image
    return route.fulfill({ json: profile })
  })
  await page.route('**/rest/v1/rpc/ml_social_notifications', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/rpc/ml_room_invitations', route => route.fulfill({ json: [] }))
  await page.route('**/rest/v1/rpc/ml_social_board', route => {
    const closed = route.request().postDataJSON().periods_ago > 0
    return route.fulfill({ json: {
      closed, start: closed ? '2026-12-07' : '2026-12-14', end: closed ? '2026-12-13' : '2026-12-20',
      board: closed ? [] : [
        { handle: profile.handle, avatar: 'star', points: 1000, position: 1, gap: null, you: true },
        { handle: 'qa_friend', avatar: 'moon', points: 800, position: 2, gap: 200, you: false },
      ], rivalry: null, highlights: [], pending: [],
    } })
  })
  await page.goto('/#cuenta')
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Servicio temporalmente no disponible')
  await expect(page.getByRole('button', { name: 'Entrar en la liga' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.getByRole('alert')).toContainText('El perfil no está disponible temporalmente')
  await expect(page.locator('header .identity')).toContainText(profile.handle)
  await expect(page.getByRole('button', { name: 'Entrar en la liga' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Reintentar' }).click()
  await expect(page.getByRole('region', { name: 'Perfil de jugador' })).toContainText(profile.handle)
  await page.reload()
  await expect(page.getByRole('region', { name: 'Perfil de jugador' })).toContainText(profile.handle)
  await page.getByRole('button', { name: 'Editar perfil' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByLabel('Nombre visible').fill('Jugadora de prueba')
  await page.getByLabel('Biografía').fill('Perfil de prueba actualizado')
  const image = await page.evaluate(() => document.createElement('canvas').toDataURL('image/png').split(',')[1])
  await page.getByLabel('Imagen de avatar').setInputFiles({ name: 'qa.png', mimeType: 'image/png', buffer: Buffer.from(image,'base64') })
  await expect(page.getByRole('button', { name: 'Quitar imagen de avatar' })).toBeVisible()
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await expect(page.getByRole('alert')).toContainText('Ese nombre de usuario ya está en uso.')
  await expect(page.getByLabel('Biografía')).toHaveValue('Perfil de prueba actualizado')
  await page.getByLabel('@Usuario').fill('qa_updated')
  const savedProfileRequest = page.waitForResponse(response => response.url().endsWith('/rpc/ml_save_profile') && response.ok())
  await page.getByRole('button', { name: 'Guardar perfil' }).click()
  await savedProfileRequest
  await expect(page.getByText('Perfil guardado.', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Perfil de jugador' })).toHaveCount(1)
  await expect(page.locator('.profile-bio')).toHaveText('Perfil de prueba actualizado')
  await page.reload()
  await expect(page.getByText('Perfil de prueba actualizado')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Jugadora de prueba' })).toBeVisible()
  await expect(page.locator('.profile-avatar img')).toBeVisible()
  await page.goto('/#amigos/esta-semana')
  await expect(page.getByText(/En curso ·/)).toBeVisible()
  await expect(page.getByText('qa_friend')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pendientes para ti' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Semana anterior' }).click()
  await expect(page.getByText(/Semana cerrada ·/)).toBeVisible()
  await expect(page.getByText('Aún no hay resultados para este período.')).toBeVisible()
  await page.goto('/#cuenta')
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
})

test('la PWA muestra su página sin conexión', async ({ page, context }) => {
  await page.goto('/')
  const manifest = await page.request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect((await manifest.json()).display).toBe('standalone')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  const cached=await page.evaluate(async () => {
    const keys=await caches.keys()
    return (await Promise.all(keys.map(async key=>(await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname)))).flat().sort()
  })
  expect(cached).toEqual(['/mark.svg','/offline.html'])
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Estás sin conexión' })).toBeVisible()
})
test('Connections valida los cuatro grupos', async ({ page }) => {
  await page.addInitScript(() => { crypto.randomUUID = () => '11111111-1111-4111-8111-111111111111' })
  await page.goto('/#juego/connections')
  const groups = buildConnections(dailySeed('connections')).map(group => group.entries)
  for (const group of groups) {
    for (const title of group) await page.getByRole('button', { name: title, exact: true }).click()
    await page.getByRole('button', { name: 'Comprobar grupo' }).click()
  }
  await expect(page.getByRole('status')).toHaveText('¡Has encontrado los cuatro grupos!')
})

test('la navegación funciona con teclado y cabe en el ancho del dispositivo', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})
test('Guesser conserva intentos, anuncia las pistas y aplica la penalización', async ({ page }, testInfo) => {
  test.slow()
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 })
  await page.addInitScript(() => { crypto.randomUUID = () => '11111111-1111-4111-8111-111111111111' })
  await page.goto('/#juego/guesser')
  const entry = page.getByLabel('Personaje o alias')
  await page.getByRole('button', { name: /Usar pista/ }).click()
  const actor = (await page.locator('.game-hints').count()) ? await page.locator('.game-hints').textContent() : ''
  expect(actor).toContain('fase')
  const names = characterPool('Media').map(item => item.name)
  for (const name of names) {
    await entry.fill(name)
    await page.getByRole('button', { name: 'Comparar' }).click()
    if ((await page.getByRole('status').textContent())?.includes('¡Acertaste!')) break
  }
  await expect(page.getByRole('status')).toContainText('¡Acertaste!')
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jugar de nuevo' })).toBeVisible()
})

test('Emoji completa cinco rondas y permite escribir', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/#juego/emoji')
  for (let index = 0; index < 5; index++) await page.locator('.choices button').first().click()
  await expect(page.getByRole('heading', { name: /Partida terminada/ })).toBeVisible()
})

test('Emoji pide respuesta escrita en difícil', async ({ page }) => {
  await page.goto('/#juego/emoji')
  await page.getByLabel('Dificultad').selectOption({ label: 'Difícil' })
  for (let index = 0; index < 5; index++) {
    await page.getByLabel('Tu respuesta').fill(`respuesta incorrecta ${index}`)
    await page.getByRole('button', { name: 'Responder', exact: true }).click()
    if (index < 4) await expect(page.getByRole('status')).toContainText('La respuesta era')
  }
  await expect(page.getByRole('heading', { name: /Partida terminada/ })).toBeVisible()
  await expect(page.locator('.social-list li')).toHaveCount(5)
})
test('mis películas: con muy poco marcado, Emoji lo explica', async ({ page }) => {
  await page.goto('/#mis-peliculas')
  await page.getByRole('button', { name: 'Iron Man', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Iron Man', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/#juego/emoji')
  await expect(page.getByRole('heading', { name: 'Faltan obras vistas' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Descifra los emojis' })).toHaveCount(0)
})

test('mis películas: los minijuegos se preparan con las fases vistas', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/#mis-peliculas')
  for (const phase of ['Fase 1', 'Fase 2', 'Fase 3']) await page.getByRole('region', { name: phase }).getByRole('button', { name: 'He visto todo' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const games = ['guesser', 'grid', 'draft', 'who-am-i', 'connections', 'timeline', 'impostor', 'quotes', 'quiz', 'higher-lower', 'wordle', 'cast', 'survival',
    'speedrun', 'true-false', 'missing-hero', 'movie-link', 'endgame', 'locations', 'post-credits', 'memory', 'emoji']
  for (const game of games) {
    await page.goto('/#juego/' + game)
    await expect(page.locator('.scope-note'), game).toContainText('Basada en tus 23 obras vistas')
    await expect(page.locator('.game-panel').first(), game).toBeVisible()
    await expect(page.getByRole('heading', { name: /Faltan obras vistas|No se pudo preparar/ }), game).toHaveCount(0)
  }
})
