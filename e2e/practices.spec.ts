import { test, expect } from '@playwright/test'
import { films } from '../src/films'
import { randomFrom, shuffle, words } from '../src/engine'

const seed = '11111111-1111-4111-8111-111111111111'
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { crypto.randomUUID = () => '11111111-1111-4111-8111-111111111111' })
})

for (const game of ['impostor','higher-lower','true-false','speedrun','survival','quotes','cast','missing-hero','movie-link','locations','post-credits','endgame']) {
  test(game + ' hasta el resultado', async ({page}) => {
    await page.goto('/#juego/' + game)
    const choice = page.locator('.choices button').first()
    await expect(choice).toBeVisible()
    for (let i=0; i<30 && await choice.isVisible(); i++) await choice.click()
    await expect(page.getByRole('heading', {name:/Partida terminada/})).toBeVisible()
  })
}

test('Wordle por nombre', async ({page}) => {
  await page.goto('/#juego/wordle')
  await page.getByLabel('Tu intento').fill(words[Math.floor(randomFrom(seed)() * words.length)])
  await page.getByRole('button',{name:'Comprobar'}).click()
  await expect(page.getByRole('status')).toContainText('Acertaste')
})

test('Timeline por fecha', async ({page}) => {
  await page.goto('/#juego/timeline')
  const rows = page.locator('.timeline li span')
  await expect(rows).toHaveCount(8)
  const date = (title: string) => films.find(f => f[0]===title)![1]
  const order = (await rows.allTextContents()).sort((a,b) => date(a).localeCompare(date(b)))
  for (const [i,title] of order.entries()) {
    const pos = (await rows.allTextContents()).indexOf(title)
    for (let j=pos; j>i; j--) await page.getByRole('button',{name:'Subir '+title,exact:true}).click()
  }
  await page.getByRole('button',{name:'Comprobar orden'}).click()
  await expect(page.getByRole('status')).toContainText('Orden correcto')
})

test('Memory completa ocho parejas', async ({page}) => {
  const rand = randomFrom(seed)
  shuffle(films,rand)
  const deck = shuffle(shuffle(films,rand).slice(0,8).flatMap(([title]) => [title,title]),rand)
  await page.goto('/#juego/memory')
  for (const title of new Set(deck)) {
    for (const [i,name] of deck.entries()) if (title===name) await page.locator('.memory-grid button').nth(i).click()
  }
  await expect(page.locator('.matched')).toHaveCount(16)
})

import { buildGrid, buildDraft, solveAssignments } from '../src/content/grid'
import { characters, characterPool } from '../src/content/catalogue'

for (const game of ['grid','draft']) {
  test(game + ' completa el equipo sin repetir', async ({page}) => {
    const slots = game === 'grid' ? buildGrid(seed,'Media').slots : buildDraft(seed,'Media').map(x => x.accepts)
    const team = solveAssignments(slots)!
    expect(new Set(team).size).toBe(game === 'grid' ? 9 : 5)
    await page.goto('/#juego/' + game)
    for (const id of team) {
      await page.getByLabel('Personaje para la casilla').fill(characters.find(c=>c.id===id)!.name)
      await page.getByRole('button',{name:'Añadir'}).click()
    }
    await expect(page.getByRole('heading',{name:/Equipo completo/})).toBeVisible()
  })
}

test('Who Am I por alias', async ({page}) => {
  const pool = characterPool('Media')
  await page.goto('/#juego/who-am-i')
  await page.getByLabel('Personaje o alias').fill(pool[Math.floor(randomFrom(seed)()*pool.length)].alias)
  await page.getByRole('button',{name:'Responder'}).click()
  await expect(page.getByRole('status')).toContainText('Acertaste')
})
