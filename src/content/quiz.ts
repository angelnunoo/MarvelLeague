import bank from './quiz.json'
import { randomFrom, shuffle } from '../engine'
import type { Difficulty } from './catalogue'

export function quizRounds(seed: string, difficulty: Difficulty, watched?: ReadonlySet<string>) {
  const random = randomFrom('practice:quiz:' + seed)
  const pool = bank.filter(item => (!watched || item.works.every(work => watched.has(work)))
    && (difficulty !== 'Experto' || item.reasoning))
  const seenWorks = new Set<string>()
  const rounds = []
  for (const item of shuffle(pool, random)) {
    if (item.works.some(work => seenWorks.has(work))) continue
    for (const work of item.works) seenWorks.add(work)
    rounds.push({ ...item, options: shuffle(item.options, random) })
    if (rounds.length === 10) return rounds
  }
  return []
}

