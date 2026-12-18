import { films } from '../films.ts'
import { characters } from './catalogue.ts'

// Obras que el jugador ha marcado como vistas. Sin marcar ninguna, la práctica usa todo el catálogo.
let current: ReadonlySet<string> | undefined
export const setScope = (watched?: ReadonlySet<string>) => { current = watched?.size ? watched : undefined }
export const getScope = () => current
export const inScope = (work: string) => !current || current.has(work)
export const scopedFilms = () => films.filter(([title]) => inScope(title))
/** Personajes presentados en una obra vista. */
export const scopedCharacters = () => characters.filter(item => inScope(item.debut))

export class NotEnough extends Error {}
export function need<T>(list: T[], minimum: number) {
  if (list.length < minimum) throw new NotEnough('Faltan obras vistas')
  return list
}
