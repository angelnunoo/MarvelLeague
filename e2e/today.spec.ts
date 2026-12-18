import { expect, test, type Page } from '@playwright/test'

const rounds = [1, 2].map(n => ({ prompt: 'Ronda de prueba ' + n, options: ['Acierto', 'Fallo'] }))

/** Cuenta simulada con estado propio: el servidor real se comprueba en tests/database.integration.mjs. */
async function account(page: Page, handle: string) {
  const user = { id: '00000000-0000-4000-8000-00000000000' + handle.length, email: handle + '@example.test' }
  const state = { day: '2026-12-17', index: 0, done: false, granted: false }
  const rpc = (name: string, body: () => unknown) => page.route('**/rest/v1/rpc/' + name, route => route.fulfill({ json: body() }))
  await page.route('**/auth/v1/token?**', route => route.fulfill({ json: { user, access_token: handle, refresh_token: handle, token_type: 'bearer', expires_in: 3600 } }))
  await page.route('**/rest/v1/rpc/**', route => route.fulfill({ json: [] }))
  await rpc('ml_player_summary', () => ({ handle, points: state.done ? 1000 : 0, friends: 1, completedToday: false }))
  await rpc('ml_today', () => ({ day: state.day, games: ['emoji', 'guesser', 'quiz', 'cast'].map(game => {
    const done = game === 'emoji' && state.done
    return { game, state: done ? 'done' : 'pending', points: done ? 1000 : null, progress: 0, total: 2 }
  }) }))
  await rpc('ml_daily_available', () => [{ game: 'emoji', completed: state.done }])
  await rpc('ml_daily_mode', () => state.done ? { day: state.day, total: 2, index: 2, score: 1000, hits: 2 } : { day: state.day, total: 2, index: state.index, ...rounds[state.index] })
  await page.route('**/rest/v1/rpc/ml_daily_mode_answer', route => {
    state.index += 1
    state.done = state.index === rounds.length
    return route.fulfill({ json: state.done ? { day: state.day, total: 2, index: 2, score: 1000, hits: 2 }
      : { day: state.day, total: 2, index: state.index, ...rounds[state.index], previousCorrect: true } })
  })
  await rpc('ml_rewards', () => {
    const fresh = state.done && !state.granted ? ['first-game'] : []
    if (fresh.length) state.granted = true
    return { daily: Number(state.done), weekly: Number(state.done), earned: state.granted ? ['first-game'] : [], fresh,
      missions: [{ id: 'd-two', period: 'day', title: 'Completa dos diarios distintos', goal: 2, progress: Number(state.done), done: false, social: false }],
      milestones: [{ code: 'first-game', title: 'Completa tu primer diario', goal: 1, progress: Number(state.done) },
        { code: 'guesser-five', title: 'Adivina cinco personajes en Guesser', goal: 5, progress: 0 }] }
  })
  await rpc('ml_profile', () => ({ handle, displayName: handle, own: true, avatar: 'star', cover: 'ember', bio: '', favoriteCharacter: 'thor',
    favoriteFilm: 'Thor', xp: state.done ? 70 : 0, streak: Number(state.done), recent: [], byGame: [] }))
  await rpc('ml_profile_extra', () => ({ banner: null, rivals: [{ handle: 'rival', games: 2, wins: 1, losses: 1, draws: 0 }] }))
  await rpc('ml_social_board', () => ({ closed: false, start: '2026-12-14', end: '2026-12-20', rivalry: null, highlights: [], pending: [],
    board: [{ handle, avatar: 'star', points: state.done ? 1000 : 0, position: 1, gap: null, you: true }] }))
  await page.goto('/#cuenta')
  await page.getByLabel('Correo electrónico').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('test-password')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.locator('header .identity')).toContainText('Mi cuenta')
  return state
}

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test('dos cuentas: reto de hoy, puntos una vez, perfil, amigos y cambio de día', async ({ browser, baseURL }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile'
  const viewport = mobile ? { width: 320, height: 720 } : { width: 1280, height: 900 }
  const [first, second] = await Promise.all([1, 2].map(async () => (await browser.newContext({ baseURL, viewport, serviceWorkers: 'block' })).newPage()))
  const errors: string[] = []
  for (const page of [first, second]) page.on('pageerror', error => errors.push(error.message))
  const shot = (name: string) => process.env.SHOTS
    ? first.screenshot({ path: `${process.env.SHOTS}/${name}-${testInfo.project.name}.png`, fullPage: true }) : Promise.resolve()
  const state = await account(first, 'jugadora')
  await account(second, 'rival')

  await first.goto('/#inicio')
  await expect(first.getByText('Hoy has completado 0 de 4')).toBeVisible()
  expect(await fits(first)).toBe(true)
  await shot('inicio')
  await first.goto('/#diario')
  await expect(first.getByText('Completa dos diarios distintos')).toBeVisible()
  expect(await fits(first)).toBe(true)
  await shot('hoy')
  await first.getByRole('region', { name: 'Retos de hoy' }).getByRole('link', { name: /Emoji/ }).click()
  await first.getByRole('button', { name: 'Acierto' }).click()
  await expect(first.getByRole('heading', { name: 'Ronda de prueba 2' })).toBeVisible()
  await first.getByRole('button', { name: 'Acierto' }).click()
  await expect(first.getByRole('heading', { name: 'Diario completado · 1000 puntos' })).toBeVisible()
  await expect(first.getByRole('list', { name: 'Nuevas recompensas' })).toContainText('Primera partida')
  await first.reload()
  await expect(first.getByRole('heading', { name: 'Diario completado · 1000 puntos' })).toBeVisible()
  await expect(first.getByRole('list', { name: 'Nuevas recompensas' })).toHaveCount(0)

  await first.goto('/#cuenta')
  const profile = first.getByRole('region', { name: 'Perfil de jugador' })
  await expect(profile).toContainText('70 XP')
  await first.getByRole('button', { name: 'Colección' }).click()
  await expect(first.getByRole('button', { name: 'Usar portada' })).toBeVisible()
  await expect(profile).toContainText('0/5')
  expect(await fits(first)).toBe(true)
  await shot('perfil')
  await first.goto('/#amigos/esta-semana')
  await expect(first.getByText('1000', { exact: false }).first()).toBeVisible()

  await second.goto('/#diario')
  await expect(second.getByText('Hoy has completado 0 de 4')).toBeVisible()

  state.day = '2026-12-18'
  state.done = false
  state.index = 0
  await first.goto('/#diario')
  await expect(first.getByText('Hoy has completado 0 de 4')).toBeVisible()
  expect(errors).toEqual([])
  await first.context().close()
  await second.context().close()
})

test('universo: el filtro de spoilers oculta fichas y cabe en 320 px', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'mobile') await page.setViewportSize({ width: 320, height: 720 })
  if (testInfo.project.name === 'mobile') {
    await page.goto('/#inicio')
    await page.getByRole('banner').getByRole('link', { name: 'Universo' }).click()
    await expect(page.getByRole('heading', { name: 'Universo', exact: true })).toBeVisible()
    expect(await fits(page)).toBe(true)
  } else await page.goto('/#universo')
  await expect(page.getByRole('link', { name: 'Thor', exact: true })).toBeVisible()
  expect(await fits(page)).toBe(true)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/universo-${testInfo.project.name}.png` })
  const sagas = page.getByRole('group', { name: 'Sagas' })
  for (const phase of [1, 2, 3, 4, 5, 6]) await expect(sagas.getByRole('button', { name: 'Fase ' + phase })).toBeVisible()
  await sagas.getByRole('button', { name: 'Fase 6' }).click()
  await expect(page.getByRole('link', { name: 'Thor', exact: true })).toHaveCount(0)
  await expect(page.locator('.portraits li').first()).toBeVisible()
  await sagas.getByRole('button', { name: 'Todo el universo' }).click()
  await page.getByRole('link', { name: 'Thor', exact: true }).click()
  await expect(page.getByRole('article', { name: 'Ficha de Thor' })).toContainText('Interpretado por')
  expect(await fits(page)).toBe(true)
  await page.getByRole('article', { name: 'Ficha de Thor' }).getByRole('img', { name: 'Thor: Ragnarok' }).click()
  await expect(page.getByRole('region', { name: 'Personajes de Thor: Ragnarok' }).getByRole('link', { name: 'Hela' })).toBeVisible()
  await page.getByRole('link', { name: '← Universo' }).click()
  await page.getByLabel('Filtrar por obras vistas').check()
  await expect(page.getByRole('link', { name: 'Thor', exact: true })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Personajes · 0' })).toBeVisible()
  await page.getByRole('button', { name: 'Películas y series' }).click()
  await expect(page.getByRole('img', { name: 'Avengers: Endgame' })).toHaveCount(0)
  await page.getByLabel('Filtrar por obras vistas').uncheck()
  await expect(page.getByRole('region', { name: 'Series' }).getByRole('img', { name: 'Agent Carter' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Avengers: Endgame' })).toBeVisible()
  expect(await fits(page)).toBe(true)
})
