// Preguntas difíciles. Formato: nivel 2-3, pregunta, respuesta, tres falsas, término que debe aparecer en el artículo, explicación.
// Solo entra lo que supera la comprobación contra el artículo en inglés de la obra. Uso repetible.
import { readFileSync, writeFileSync } from 'node:fs'
import { spanishTitle } from '../src/content/titles.ts'
import { bank, more } from './hard-questions-data.mjs'
import { fresh } from './hard-questions-new.mjs'

const article = {
  'Thor: The Dark World': 'Thor: The Dark World', 'What If...?': 'What If...? (TV series)', 'Echo': 'Echo (miniseries)',
  'Secret Invasion': 'Secret Invasion (miniseries)', 'Agatha All Along': 'Agatha All Along', 'Wonder Man': 'Wonder Man (TV series)',
  'Daredevil': 'Daredevil (TV series)', 'Jessica Jones': 'Jessica Jones (TV series)', 'Luke Cage': 'Luke Cage (TV series)', 'Iron Fist': 'Iron Fist (TV series)',
  'Iron Man': 'Iron Man (2008 film)', 'The Incredible Hulk': 'The Incredible Hulk (film)', 'Thor': 'Thor (film)',
  'The Avengers': 'The Avengers (2012 film)', 'Guardians of the Galaxy': 'Guardians of the Galaxy (film)', 'Ant-Man': 'Ant-Man (film)',
  'Doctor Strange': 'Doctor Strange (2016 film)', 'Black Panther': 'Black Panther (film)', 'Captain Marvel': 'Captain Marvel (film)',
  'Black Widow': 'Black Widow (2021 film)', 'Eternals': 'Eternals (film)', 'WandaVision': 'WandaVision', 'Loki': 'Loki (TV series)',
  'Hawkeye': 'Hawkeye (miniseries)', 'Moon Knight': 'Moon Knight (miniseries)', 'Ms. Marvel': 'Ms. Marvel (miniseries)',
}
const path = 'src/content/quiz.json'
const list = JSON.parse(readFileSync(path, 'utf8'))
const pages = new Map(), rejected = []
const page = async work => {
  const title = (article[work] ?? work).replaceAll(' ', '_')
  if (!pages.has(work)) {
    const response = await fetch('https://en.wikipedia.org/w/index.php?action=raw&title=' + encodeURIComponent(title), { headers: { 'user-agent': 'content-check/1.0' } })
    pages.set(work, response.ok ? (await response.text()).replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1') : '')
  }
  return { text: pages.get(work), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(title) }
}
const slug = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
let added = 0
for (const [work, rows] of [...Object.entries(bank), ...Object.entries(more), ...Object.entries(fresh)]) {
  const source = await page(work)
  for (const [tier, question, answer, a, b, c, evidence, explanation] of rows) {
    const prompt = `En «${spanishTitle(work)}», ${question}`
    if (list.some(item => item.prompt === prompt)) continue
    if (source.text.length < 5000 || !new RegExp(evidence, 'i').test(source.text)) { rejected.push(`${work}: ${question} [${evidence}]`); continue }
    const id = 'h-' + slug(work) + '-' + slug(answer).slice(0, 24)
    list.push({ id: list.some(item => item.id === id) ? id + '-' + slug(question).slice(-20) : id,
      works: [work], prompt, options: [answer, a, b, c], answer, explanation, reasoning: true, tier, source: source.url })
    added++
  }
}
writeFileSync(path, JSON.stringify(list, null, 2) + '\n')
console.log('Añadidas:', added, 'Total:', list.length, 'Rechazadas:', rejected.length)
console.log(rejected.join('\n'))
