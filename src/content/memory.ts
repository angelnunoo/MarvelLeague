import { films } from '../films.ts'
import { randomFrom, shuffle } from '../engine.ts'
import { characters } from './catalogue.ts'

export function memoryDeck(seed: string) {
  const random = randomFrom('memory:' + seed)
  const cast = random() < 0.5
  const actors = new Set<string>()
  const pairs: [string, string][] = cast
    ? shuffle(characters, random).filter(item => !actors.has(item.actor) && !!actors.add(item.actor)).slice(0, 8).map(item => [item.name, item.actor])
    : shuffle(films, random).slice(0, 8).map(([title, date]) => [title, new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date))])
  // `title` identifica la pareja y `value` es lo que se muestra en la carta.
  const deck = shuffle(pairs.flatMap(([title, other]) => [{ title, value: title }, { title, value: other }]), random)
  return { cast, deck }
}
