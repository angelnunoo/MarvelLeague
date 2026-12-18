import { randomFrom, shuffle } from '../engine'
import { characters, tierFor, type Difficulty } from './catalogue'
import { getScope, NotEnough, scopedCharacters } from './scope'

// Limita cada casilla a los personajes ya presentados en obras vistas.
const limit = (list: Criterion[]) => {
  if (!getScope()) return list
  const allowed = new Set<string>(scopedCharacters().map(item => item.id))
  return list.map(item => ({ ...item, accepts: item.accepts.filter(id => allowed.has(id)) }))
}

type Criterion = { label: string; accepts: (typeof characters)[number]['id'][] }
const filter = (label: string, predicate: (character: typeof characters[number]) => boolean): Criterion => ({
  label, accepts: characters.filter(predicate).map(character => character.id),
})

const rows = [
  filter('Debutó hasta 2011', item => item.year <= 2011),
  filter('Debutó a partir de 2010', item => item.year >= 2010),
  filter('Debutó a partir de 2014', item => item.year >= 2014),
  filter('Debutó en la fase 1', item => item.phase === 1),
  filter('Debutó en la fase 2', item => item.phase === 2),
  filter('Debutó en la fase 3', item => item.phase === 3),
  filter('Debutó en la fase 4 o posterior', item => item.phase >= 4),
  filter('Género femenino', item => item.gender === 'Femenino'),
  filter('Especie humana', item => item.species === 'Humano'),
  filter('No es humano', item => !!item.species && item.species !== 'Humano'),
]
const columns = [
  filter('Héroe', item => item.role === 'Héroe'),
  filter('Género masculino', item => item.gender === 'Masculino'),
  filter('Tiene una habilidad registrada', item => item.skills.length > 0),
  filter('Fuerza sobrehumana o combate', item => item.skills.includes('Fuerza sobrehumana') || item.skills.includes('Combate')),
  filter('Con al menos dos apariciones registradas', item => item.works.length >= 2),
  filter('Figura en los Vengadores o Guardianes', item => item.teams.includes('Vengadores') || item.teams.includes('Guardianes de la Galaxia')),
  filter('Villano', item => item.role === 'Villano'),
  filter('Antihéroe', item => item.role === 'Antihéroe'),
  filter('Vuela', item => item.skills.includes('Vuelo')),
  filter('Usa magia o portales', item => item.skills.includes('Magia') || item.skills.includes('Portales')),
  filter('Ingeniería o armadura', item => item.skills.includes('Ingeniería') || item.skills.includes('Armadura')),
  filter('Espionaje o combate', item => item.skills.includes('Espionaje') || item.skills.includes('Combate')),
]


// Emparejamiento por caminos aumentantes: decide en tiempo polinómico si cada casilla puede tener un personaje distinto.
export function solveAssignments(slots: readonly (readonly string[])[], taken = new Set<string>()): string[] | null {
  const owner = new Map<string, number>()
  const place = (slot: number, visited: Set<string>): boolean => slots[slot].some(id => {
    if (taken.has(id) || visited.has(id)) return false
    visited.add(id)
    const other = owner.get(id)
    if (other !== undefined && !place(other, visited)) return false
    owner.set(id, slot)
    return true
  })
  if (!slots.every((_, slot) => place(slot, new Set()))) return null
  const result: string[] = []
  for (const [id, slot] of owner) result[slot] = id
  return result
}

export function buildGrid(seed: string, difficulty: Difficulty) {
  const random = randomFrom(seed)
  const spread = tierFor(difficulty)
  const options = shuffle(limit(columns), random).sort((a, b) => spread >= 2 ? a.accepts.length - b.accepts.length : b.accepts.length - a.accepts.length)
  const candidates = options.flatMap((first, index) => options.slice(index + 1).flatMap((second, next) => options.slice(index + next + 2).map(third => [first, second, third])))
  for (const group of shuffle(candidates.slice(0, Math.ceil(candidates.length / 2)), random)) {
    const arrangedRows = shuffle(limit(rows), random).slice(0, 3)
    const arrangedColumns = shuffle(group, random)
    const slots = arrangedRows.flatMap(row => arrangedColumns.map(column => row.accepts.filter(id => column.accepts.includes(id))))
    if (solveAssignments(slots)) return { rows: arrangedRows, columns: arrangedColumns, slots }
  }
  throw new NotEnough('El catálogo no permite un tablero con nueve personajes distintos.')
}

export function buildDraft(seed: string, difficulty: Difficulty) {
  const random = randomFrom(seed)
  const pool = limit([...rows, ...columns.slice(tierFor(difficulty) >= 2 ? 3 : 0)])
  for (let attempt = 0; attempt < 100; attempt++) {
    const picked = shuffle(pool, random).slice(0, 5)
    if (solveAssignments(picked.map(item => item.accepts))) return picked
  }
  throw new NotEnough('El catálogo no permite un equipo de cinco.')
}
