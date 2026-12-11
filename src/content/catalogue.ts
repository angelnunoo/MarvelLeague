import charactersJson from './characters.json'
import worksJson from './works.json'

export const characters = charactersJson
export type Character = (typeof characters)[number]
export const works = worksJson
export const difficulties = ['Fácil', 'Media', 'Difícil', 'Experto'] as const
export type Difficulty = typeof difficulties[number]
export const tierFor = (difficulty: Difficulty) => difficulties.indexOf(difficulty)
export const normalizeAnswer = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '')
  .toLocaleLowerCase('es').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function characterPool(difficulty: Difficulty) {
  const level = tierFor(difficulty)
  return characters.filter(character => level === 0 ? character.tier <= 1 : character.tier >= level - 1)
}
