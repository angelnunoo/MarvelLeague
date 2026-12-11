import { randomFrom, shuffle } from '../engine'
import { characters, tierFor, type Difficulty } from './catalogue'

type Criterion = { label: string; accepts: (typeof characters)[number]['id'][] }
const filter = (label: string, predicate: (character: typeof characters[number]) => boolean): Criterion => ({
  label, accepts: characters.filter(predicate).map(character => character.id),
})

const rows = [
  filter('Debutó hasta 2011', item => item.year <= 2011),
  filter('Debutó a partir de 2010', item => item.year >= 2010),
  filter('Debutó a partir de 2014', item => item.year >= 2014),
]
const columns = [
  filter('Héroe', item => item.role === 'Héroe'),
  filter('Género masculino', item => item.gender === 'Masculino'),
  filter('Tiene una habilidad registrada', item => item.skills.length > 0),
  filter('Fuerza sobrehumana o combate', item => item.skills.includes('Fuerza sobrehumana') || item.skills.includes('Combate')),
  filter('Con al menos dos apariciones registradas', item => item.works.length >= 2),
  filter('Figura en los Vengadores o Guardianes', item => item.teams.includes('Vengadores') || item.teams.includes('Guardianes de la Galaxia')),
]


export function solveAssignments(slots: readonly (readonly string[])[], taken = new Set<string>()): string[] | null {
  if (!slots.length) return []
  for (const id of slots[0]) {
    if (taken.has(id)) continue
    const rest = solveAssignments(slots.slice(1), new Set([...taken, id]))
    if (rest) return [id, ...rest]
  }
  return null
}

export function buildGrid(seed: string, difficulty: Difficulty) {
  const random = randomFrom(seed)
  const arrangedRows = shuffle(rows, random)
  const spread = tierFor(difficulty)
  const options = shuffle(columns, random).sort((a, b) => spread >= 2 ? a.accepts.length - b.accepts.length : b.accepts.length - a.accepts.length)
  const candidates = options.flatMap((first, index) => options.slice(index + 1).flatMap((second, next) => options.slice(index + next + 2).map(third => [first, second, third])))
  for (const group of candidates) {
    const arrangedColumns = shuffle(group, random)
    const slots = arrangedRows.flatMap(row => arrangedColumns.map(column => row.accepts.filter(id => column.accepts.includes(id))))
    if (solveAssignments(slots)) return { rows: arrangedRows, columns: arrangedColumns, slots }
  }
  throw Error('El catálogo no permite un tablero con nueve personajes distintos.')
}

export function buildDraft(seed: string, difficulty: Difficulty) {
  const random = randomFrom(seed)
  return [rows[0], rows[2], ...shuffle(columns.slice(tierFor(difficulty) >= 2 ? 3 : 0), random).slice(0, 3)]
}
