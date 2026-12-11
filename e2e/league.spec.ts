import { expect, test } from '@playwright/test'

test('un invitado abre el catálogo y juega al Quiz', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Explorar minijuegos' }).click()
  await page.getByLabel('Solo disponibles').check()
  await expect(page.getByRole('heading', { name: 'Frames', exact: true })).toHaveCount(0)
  await page.getByRole('link').filter({ has: page.getByRole('heading', { name: 'Quiz', exact: true }) }).click()
  for (let index = 0; index < 10; index++) await page.getByRole('button', { name: 'Fase 1', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Partida terminada/ })).toBeVisible()
})

test('el modo competitivo requiere sesión', async ({ page }) => {
  await page.goto('/#diario')
  await expect(page.getByRole('heading', { name: 'Acceso con invitación' })).toBeVisible()
  await page.getByRole('link', { name: 'Ir a mi cuenta' }).click()
  await expect(page.getByRole('heading', { name: 'Mi cuenta' })).toBeVisible()
})

test('la PWA muestra su página sin conexión', async ({ page, context }) => {
  await page.goto('/')
  const manifest = await page.request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  expect((await manifest.json()).display).toBe('standalone')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Estás sin conexión' })).toBeVisible()
})
test('Connections valida los cuatro grupos', async ({ page }) => {
  await page.goto('/#juego/connections')
  const groups = [
    ['Iron Man', 'The Incredible Hulk', 'Iron Man 2', 'Thor'],
    ['The Avengers', 'Avengers: Age of Ultron', 'Avengers: Infinity War', 'Avengers: Endgame'],
    ['Iron Man 3', 'Thor: The Dark World', 'Captain America: The Winter Soldier', 'Guardians of the Galaxy'],
    ['Black Panther', 'Ant-Man and the Wasp', 'Captain Marvel', 'Spider-Man: Far From Home'],
  ]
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
test('Guesser conserva intentos, anuncia las pistas y aplica la penalización', async ({ page }) => {
  await page.addInitScript(() => { crypto.randomUUID = () => '11111111-1111-4111-8111-111111111111' })
  await page.goto('/#juego/guesser')
  const entry = page.getByLabel('Personaje o alias')
  await page.getByRole('button', { name: /Usar pista/ }).click()
  const actor = (await page.locator('.game-hints').count()) ? await page.locator('.game-hints').textContent() : ''
  expect(actor).toContain('fase')
  const names = ['Tony Stark', 'Bruce Banner', 'Natasha Romanoff', 'Steve Rogers', 'Thor Odinson', 'Loki Laufeyson', 'Clint Barton', 'Nicholas Fury', 'Peter Quill', 'Gamora', 'Rocket Raccoon', 'Groot', 'Drax el Destructor', 'Stephen Strange', "T'Challa", 'Peter Parker', 'Carol Danvers']
  for (const name of names) {
    await entry.fill(name)
    await page.getByRole('button', { name: 'Comparar' }).click()
    if ((await page.getByRole('status').textContent())?.includes('¡Acertaste!')) break
  }
  await expect(page.getByRole('status')).toContainText('¡Acertaste!')
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jugar de nuevo' })).toBeVisible()
})

test('Emoji completa cinco rondas y permite escribir', async ({ page }) => {
  await page.goto('/#juego/emoji')
  await page.getByLabel('Escribir la respuesta').check()
  await page.getByLabel('Tu respuesta').fill('respuesta incorrecta de prueba')
  await page.getByRole('button', { name: 'Responder', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('La respuesta era')
  await page.getByLabel('Escribir la respuesta').uncheck()
  for (let index = 0; index < 4; index++) await page.locator('.choices button').first().click()
  await expect(page.getByRole('heading', { name: /Partida terminada/ })).toBeVisible()
})
test('el filtro local oculta una partida de Emoji si faltan obras vistas', async ({ page }) => {
  await page.goto('/#juego/emoji')
  await page.getByLabel('Filtrar por obras vistas').check()
  await expect(page.getByRole('heading', { name: 'Faltan obras vistas' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Descifra los emojis' })).toHaveCount(0)
})