import charactersJson from './characters.json' with { type: 'json' }
import extraJson from './extra-characters.json' with { type: 'json' }
import worksJson from './works.json' with { type: 'json' }

// Los retos diarios usan la tabla de PostgreSQL (characters.json); la práctica suma también las fichas nuevas.
export const characters = [...charactersJson, ...extraJson]
// El nombre de estas variantes delata a su intérprete.
export const givesAwayActor = (name: string) => name.includes('(')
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

const spanishAliases: Record<string,string[]> = {
  'iron-man':['Hombre de Hierro','Ironman'], 'black-widow':['Viuda Negra','Natasha Romanova'],
  'captain-america':['Capitán América'], hawkeye:['Ojo de Halcón'],
  'doctor-strange':['Doctor Extraño','Dr Strange'], 'black-panther':['Pantera Negra','Tchalla'],
  'spider-man':['Spiderman','Hombre Araña','El Hombre Araña'], 'captain-marvel':['Capitana Marvel'],
  'star-lord':['Starlord'], 'nick-fury':['Nick Furia'], hulk:['La Masa'],
  'kate-bishop':['Kate Bishop'], 'winter-soldier':['Soldado de Invierno'], 'red-skull':['Cráneo Rojo'], 'war-machine':['Máquina de Guerra'],
  falcon:['Halcón'], 'ant-man':['Hombre Hormiga'], wasp:['Avispa'], vulture:['Buitre'], 'yelena':['Viuda Blanca'], 'shang-chi':['Shang Chi'], 'ms-marvel':['Ms. Marvel','Kamala'], 'moon-knight':['Caballero Luna']
}

export function namesOf(item: Pick<Character,'name'|'id'|'alias'>) {
  return [...new Set([item.name,item.alias,...(spanishAliases[item.id] ?? [])])]
}
export function identify<T extends Pick<Character,'name'|'id'|'alias'>>(pool: T[], value: string) {
  const key = normalizeAnswer(value)
  if (!key) return
  const exact = pool.filter(c => namesOf(c).some(name => normalizeAnswer(name) === key))
  return exact.length === 1 ? exact[0] : undefined
}
