import { expect, test } from '@playwright/test'

test('un invitado abre el catálogo y juega al Quiz', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Explorar minijuegos' }).click()
  await page.getByLabel('Solo disponibles').check()
  await expect(page.getByRole('heading', { name: 'Frames', exact: true })).toHaveCount(0)
  await page.getByRole('link').filter({ has: page.getByRole('heading', { name: 'Quiz', exact: true }) }).click()
  for (let index = 0; index < 10; index++) await page.locator('.choices button').first().click()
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

test('Emoji muestra opciones en fácil y completa cinco rondas', async ({ page }) => {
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
})
test('el filtro local oculta una partida de Emoji si faltan obras vistas', async ({ page }) => {
  await page.goto('/#juego/emoji')
  await page.getByLabel('Filtrar por obras vistas').check()
  await expect(page.getByRole('heading', { name: 'Faltan obras vistas' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Descifra los emojis' })).toHaveCount(0)
})
test('320 px: catálogo, comparación y regreso a la práctica', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#juegos')
  await expect(page.locator('.cards a')).toHaveCount(24)
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  expect(await fits()).toBe(true)
  await page.locator('.cards a[href="#juego/guesser"]').click()
  await page.getByLabel('Personaje o alias').fill('Tony Stark')
  await page.getByRole('button', { name: 'Comparar' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  expect(await fits()).toBe(true)
  await page.goto('/#juegos')
  await expect(page.getByRole('link', {name:'Volver a Guesser'})).toBeVisible()
})

test('Guesser identifica alias y evita gastar intentos repetidos',async ({page})=>{
  await page.addInitScript(()=>{crypto.randomUUID=()=> '11111111-1111-4111-8111-111111111111'})
  await page.goto('/#juego/guesser')
  const field=page.getByLabel('Personaje o alias')
  await field.fill('Viuda Negra')
  await page.getByRole('button',{name:'Comparar'}).click()
  await expect(page.locator('.comparison tbody tr')).toHaveCount(1)
  await field.fill('Natasha Romanoff')
  await page.getByRole('button',{name:'Comparar'}).click()
  await expect(page.getByRole('status')).toContainText('Ya probaste')
  await expect(page.locator('.comparison tbody tr')).toHaveCount(1)
})

test('A 320 px se puede entrar a todas las prácticas sin desplazamiento lateral',async ({page})=>{
  await page.setViewportSize({width:320,height:680})
  await page.goto('/#juegos')
  await expect(page.locator('.cards a')).toHaveCount(24)
  const links=await page.locator('.cards a').evaluateAll(elements=>elements.map(a=>a.getAttribute('href')!))
  const overflow:string[]=[]
  for(const href of links){
    await page.goto('/'+href)
    await expect(page.locator('main h1')).toBeVisible()
    await page.waitForTimeout(200)
    const width=await page.evaluate(()=>document.documentElement.scrollWidth)
    if(width>320) overflow.push(href+' '+width)
  }
  expect(overflow).toEqual([])
})

test('Quiz filtra por obras y conserva el historial sin revelar una solución futura',async ({page})=>{
  await page.goto('/#juego/quiz')
  await page.getByLabel('Filtrar por obras vistas').check()
  await expect(page.getByText('Faltan obras vistas')).toBeVisible()
  await page.getByLabel('Filtrar por obras vistas').uncheck()
  const first = await page.locator('.story h2').innerText()
  await page.locator('.choices button').first().click()
  await page.reload()
  await expect(page.locator('.story h2')).not.toHaveText(first)
})

test('recarga de prácticas conserva intentos y pistas sin volver a cobrarlos',async ({page})=>{
  await page.addInitScript(()=>{crypto.randomUUID=()=> '11111111-1111-4111-8111-111111111111'})
  await page.goto('/#juego/guesser')
  await page.getByLabel('Personaje o alias').fill('Viuda Negra')
  await page.getByRole('button',{name:'Comparar'}).click()
  await page.getByRole('button',{name:/Usar pista/}).click()
  await page.reload()
  await expect(page.locator('.game-score')).toContainText('810 pts')
  await expect(page.locator('.comparison tbody tr')).toHaveCount(1)
  await page.goto('/#juego/emoji')
  await page.locator('.choices button').first().click()
  await page.getByRole('button',{name:/Mostrar pista/}).click()
  const symbols=await page.locator('.emoji-panel').innerText()
  await page.reload()
  await expect(page.locator('.emoji-panel')).toHaveText(symbols)
  await expect(page.locator('.game-top')).toContainText('2 / 5')
  await expect(page.getByRole('button',{name:/Mostrar pista/})).toHaveCount(0)
})

test('un invitado pierde la conexión y puede seguir con el Quiz', async ({page,context})=>{
  await page.goto('/#juego/quiz')
  await expect(page.locator('.story h2')).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByRole('alert')).toContainText('Sin conexión')
  await page.locator('.choices button').first().click()
  await expect(page.locator('.story .eyebrow')).toContainText('2 / 10')
  await context.setOffline(false)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
