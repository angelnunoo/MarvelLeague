import { randomFrom, shuffle } from '../engine.ts'
import { need, scopedCharacters, scopedFilms } from './scope.ts'

export function memoryDeck(seed: string) {
  const random = randomFrom('memory:' + seed)
  const performers = new Set(scopedCharacters().map(item => item.actor)).size
  const films = scopedFilms()
  const roll = random()
  const cast = films.length < 8 || (performers >= 8 && roll < 0.5)
  if (cast) need(scopedCharacters().filter((item, index, list) => list.findIndex(other => other.actor === item.actor) === index), 8)
  const actors = new Set<string>()
  const pairs: [string, string][] = cast
    ? shuffle(scopedCharacters(), random).filter(item => !actors.has(item.actor) && !!actors.add(item.actor)).slice(0, 8).map(item => [item.name, item.actor])
    : shuffle(films, random).slice(0, 8).map(([title, date]) => [title, new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date))])
  // `title` identifica la pareja y `value` es lo que se muestra en la carta.
  const deck = shuffle(pairs.flatMap(([title, other]) => [{ title, value: title }, { title, value: other }]), random)
  return { cast, deck }
}
