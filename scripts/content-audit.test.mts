// Cuenta el contenido único que puede salir en una partida, muestreando los generadores reales.
import { test } from 'vitest'
import { writeFileSync } from 'node:fs'
import { difficulties, characterPool, characters } from '../src/content/catalogue'
import { practiceRounds, bank } from '../src/content/bank'
import { emojiRounds } from '../src/content/emoji'
import { contentGames, contentRounds } from '../src/content/trivia'
import { buildGrid, buildDraft } from '../src/content/grid'
import * as engine from '../src/engine'
import { films } from '../src/films'

test('auditoría de contenido', async () => {
  const connections = await import('../src/content/connections' + '.ts').catch(() => null)
  const result: Record<string, Record<string, number>> = {}
  const games = ['quiz', 'survival', 'speedrun', 'true-false'] as const
  const add = (game: string, level: string, keys: Set<string>) => { (result[game] ??= {})[level] = keys.size }
  const all: Record<string, Set<string>> = {}
  for (const difficulty of difficulties) {
    const found: Record<string, Set<string>> = {}
    const note = (game: string, key: string) => { (found[game] ??= new Set()).add(key); (all[game] ??= new Set()).add(key) }
    for (let day = 0; day < 1500; day++) {
      const seed = `audit:${day}:${difficulty}`
      for (const game of games) for (const q of practiceRounds(game, seed, difficulty, [])) note(game, q.id)
      for (const e of emojiRounds(seed, difficulty)) note('emoji', e.answer)
      for (const game of contentGames) for (const r of contentRounds(game, seed, difficulty)) note(game, r.prompt + '|' + r.answer)
      note('grid', buildGrid(seed, difficulty).rows.map(x => x.label).sort().join() + buildGrid(seed, difficulty).columns.map(x => x.label).sort().join())
      note('draft', buildDraft(seed, difficulty).map(x => x.label).sort().join())
      if (connections) note('connections', connections.buildConnections(seed).map((g: { title: string }) => g.title).sort().join())
    }
    for (const c of characterPool(difficulty)) { note('guesser', c.id); note('who-am-i', c.id) }
    for (const game of Object.keys(found)) add(game, difficulty, found[game])
  }
  for (const game of Object.keys(all)) result[game].total = all[game].size
  if (!connections) result.connections = { total: 1 }
  result.wordle = { total: engine.words.length }
  const sequences = await import('../src/content/sequences' + '.ts').catch(() => null)
  const releases = new Set<string>(), comparisons = new Set<string>(), pairs = new Set<string>(), events = new Set<string>()
  const memory = await import('../src/content/memory' + '.ts').catch(() => null)
  for (let day = 0; day < 1500; day++) {
    for (const q of engine.questions('higher-lower', engine.randomFrom('h' + day))) comparisons.add(q.prompt)
    if (sequences) for (const item of sequences.timelineRound('t' + day).order) events.add(item)
    else for (const [title] of engine.shuffle(films, engine.randomFrom('t' + day)).slice(0, 8)) releases.add(title)
    if (memory) for (const card of memory.memoryDeck('m' + day).deck) pairs.add(card.title)
    else for (const [title] of engine.shuffle(films, engine.randomFrom('m' + day)).slice(0, 8)) pairs.add(title)
  }
  result.timeline = { total: (sequences ? events : releases).size }
  result['higher-lower'] = { total: comparisons.size }
  result.memory = { total: pairs.size }
  result._base = { personajes: characters.length, hechos: bank.length }
  writeFileSync(process.env.AUDIT_OUT ?? 'audit.json', JSON.stringify(result))
}, 600000)
