import type { GameId } from './catalog'
import { sequences } from './content/sequences.ts'
import { need, allFilms, scopedFilms, inScope } from './content/scope.ts'
import { spanishTitle } from './content/titles.ts'

export const madridDay = (date: Date) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date)

export function nextMadridDay(date: Date) {
  const day = madridDay(date)
  let start = date.getTime()
  let end = start + 26 * 3600000
  while (end - start > 1) {
    const middle = Math.floor((start + end) / 2)
    if (madridDay(new Date(middle)) === day) start = middle
    else end = middle
  }
  return end
}

export function randomFrom(seed: string) {
  let state = 2166136261
  for (const point of seed) state = Math.imul(state ^ point.codePointAt(0)!, 16777619)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function shuffle<T>(values: readonly T[], random: () => number) {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}

export type Question = { prompt: string; options: string[]; answer: string }

export function questions(game: GameId, random: () => number): Question[] {
  if (game === 'higher-lower') {
    // Siete comparaciones de sucesos de una misma película y tres de estrenos.
    const seenFilms = scopedFilms()
    const story = shuffle(sequences.filter(item => inScope(item.work)), random).slice(0, 7).map(({ work, events }) => {
      const [first, second] = shuffle(events.map((_, index) => index), random)
      return { prompt: `En «${spanishTitle(work)}», ¿qué ocurre primero?`, options: [events[first], events[second]], answer: events[Math.min(first, second)] }
    })
    const picked = shuffle(seenFilms, random).slice(0, 6)
    const releases = [0, 2, 4].filter(index => index + 1 < picked.length).map(index => {
      const [[title, date], [other, otherDate]] = [picked[index], picked[index + 1]]
      return { prompt: '¿Cuál se estrenó primero?', options: [spanishTitle(title), spanishTitle(other)], answer: spanishTitle(date < otherDate ? title : other) }
    })
    return need(shuffle([...story, ...releases], random), 3)
  }
  const ordered = shuffle(need([...scopedFilms()], 3), random)
  const counts: Partial<Record<GameId, number>> = { impostor: 5, 'true-false': 15, survival: 23, speedrun: 23 }
  const phases = [...new Set(allFilms.map(film => film[2]))]
  // Otra fase al azar, con al menos tantas películas como se pidan.
  const otherPhase = (phase: number, minimum = 1) => {
    const others = phases.filter(value => value !== phase && allFilms.filter(film => film[2] === value).length >= minimum)
    return others[Math.floor(random() * others.length)]
  }
  return ordered.slice(0, counts[game] ?? 10).map(([title, , phase]) => {
    if (game === 'impostor') {
      const shared = otherPhase(phase, 3)
      const group = shuffle(allFilms.filter(film => film[2] === shared), random).slice(0, 3)
      return { prompt: '¿Qué película pertenece a una fase distinta de las otras tres?', options: shuffle([...group.map(film => film[0]), title], random), answer: title }
    }
    if (game === 'true-false') {
      const claim = random() < 0.5 ? phase : otherPhase(phase)
      return { prompt: `${title} pertenece a la fase ${claim}.`, options: ['Verdadero', 'Falso'], answer: claim === phase ? 'Verdadero' : 'Falso' }
    }
    return { prompt: `¿A qué fase pertenece ${title}?`, options: phases.map(value => `Fase ${value}`), answer: `Fase ${phase}` }
  })
}

export const normalizeWord = (value: string) => value.normalize('NFD').replace(/\p{M}|\s/gu, '').toUpperCase()

export function gradeWord(attempt: string, answer: string) {
  const remaining = [...answer]
  const grades: ("miss" | "exact" | "partial")[] = [...attempt].map((letter, index) => {
    if (letter !== answer[index]) return 'miss'
    remaining[index] = ''
    return 'exact'
  })
  for (const [index, letter] of [...attempt].entries()) {
    if (grades[index] === 'exact') continue
    const match = remaining.indexOf(letter)
    if (match === -1) continue
    grades[index] = 'partial'
    remaining[match] = ''
  }
  return grades
}

export const words = ['THOR', 'LOKI', 'HULK', 'ODIN', 'WANDA', 'GROOT', 'STARK', 'ROCKET', 'VISION', 'FALCON', 'SHURI', 'OKOYE', 'NAKIA', 'NAMOR',
  'WONG', 'MORDO', 'HELA', 'KORG', 'MANTIS', 'NEBULA', 'GAMORA', 'DRAX', 'YONDU', 'RONAN', 'ULTRON', 'THANOS', 'PEPPER', 'QUILL',
  'ROGERS', 'BARTON', 'BANNER', 'PARKER', 'DANVERS', 'RHODEY', 'BUCKY', 'YELENA', 'WENWU', 'KATY', 'SERSI', 'IKARIS', 'THENA',
  'KINGO', 'SYLVIE', 'MOBIUS', 'KAMALA', 'AGATHA', 'ZEMO', 'WASP', 'SHARON', 'PEGGY', 'FURY', 'HILL', 'LUIS', 'COULSON']

