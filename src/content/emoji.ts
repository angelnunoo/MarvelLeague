import { normalizeAnswer, tierFor, type Difficulty } from './catalogue'
import { randomFrom, shuffle } from '../engine'

const entries = [
  ['Personaje', 'Spider-Man', 'Peter Parker', ['🕷️', '🕸️', '🏙️'], 'Debuta con Tom Holland en Civil War.', 0],
  ['Personaje', 'Thor', 'Thor Odinson', ['🔨', '⚡', '🌈'], 'Su primera película lleva su nombre.', 0],
  ['Personaje', 'Iron Man', 'Tony Stark', ['🦾', '🔴', '⚙️'], 'Abre la primera fase del UCM.', 0],
  ['Personaje', 'Rocket', 'Rocket Raccoon', ['🦝', '🚀', '🛠️'], 'Bradley Cooper pone su voz.', 1],
  ['Película', 'Black Panther', 'Pantera Negra', ['🐈‍⬛', '👑', '💎'], 'La protagoniza Chadwick Boseman.', 0],
  ['Película', 'Guardians of the Galaxy', 'Guardianes de la Galaxia', ['🎧', '🌌', '🦝', '🌱'], 'Película de la fase 2.', 1],
  ['Película', 'Doctor Strange', 'Doctor Extraño', ['🩺', '🌀', '⏳'], 'Debut del personaje de Benedict Cumberbatch.', 2],
  ['Película', 'Spider-Man: No Way Home', 'Spider-Man Sin camino a casa', ['🕷️', '🕷️', '🕷️', '🌀'], 'Estrenada en diciembre de 2021.', 3],
  ['Serie', 'WandaVision', 'Bruja Escarlata y Visión', ['📺', '❤️', '🧙‍♀️'], 'La primera serie de la fase 4.', 0],
  ['Serie', 'Hawkeye', 'Ojo de Halcón', ['🏹', '🎄', '🐕'], 'Serie con Clint Barton y Kate Bishop.', 1],
  ['Serie', 'Moon Knight', 'Caballero Luna', ['🌙', '🏜️', '🏺'], 'La protagoniza Oscar Isaac.', 2],
  ['Serie', 'Agatha All Along', 'Agatha en todas partes', ['🧙‍♀️', '🛣️', '🎶'], 'Serie centrada en Agatha Harkness.', 3],
  ['Acontecimiento', 'Batalla de Nueva York', 'Battle of New York', ['🗽', '🛸', '🌀'], 'La batalla final de The Avengers.', 1],
  ['Acontecimiento', 'El Chasquido', 'El Chasquido de Thanos', ['🫰', '💎', '🌫️'], 'Ocurre al final de Infinity War.', 2],
  ['Acontecimiento', 'Batalla de Wakanda', 'Battle of Wakanda', ['🐈‍⬛', '🛡️', '🌾', '⚔️'], 'Tiene lugar en Infinity War.', 3],
  ['Personaje', 'Drax', 'Drax el Destructor', ['🔪', '🔪', '🪐'], 'Integrante de los Guardianes interpretado por Dave Bautista.', 3],
] as const

const evidence: Record<string, string> = {
  'Spider-Man': 'Captain America: Civil War', Thor: 'Thor', 'Iron Man': 'Iron Man',
  Rocket: 'Guardians of the Galaxy', 'Black Panther': 'Black Panther',
  'Guardians of the Galaxy': 'Guardians of the Galaxy', 'Doctor Strange': 'Doctor Strange',
  'Spider-Man: No Way Home': 'Spider-Man: No Way Home', WandaVision: 'WandaVision', Hawkeye: 'Hawkeye',
  'Moon Knight': 'Moon Knight', 'Agatha All Along': 'Agatha All Along',
  'Batalla de Nueva York': 'The Avengers', 'El Chasquido': 'Avengers: Infinity War',
  'Batalla de Wakanda': 'Avengers: Infinity War', Drax: 'Guardians of the Galaxy',
}

export function emojiRounds(seed: string, difficulty: Difficulty, watched?: ReadonlySet<string>) {
  const random = randomFrom(seed)
  const tier = tierFor(difficulty)
  const allowed = entries.filter(entry => !watched || watched.has(evidence[entry[1]]))
  const pool = allowed.filter(entry => tier === 0 ? entry[5] <= 1 : tier === 1 ? entry[5] <= 2 : entry[5] >= tier - 1)
  if (watched && (pool.length < 5)) return []
  return shuffle(pool, random).slice(0, 5).map(([category, answer, alias, symbols, hint]) => {
    const sameCategory = allowed.filter(entry => entry[0] === category && entry[1] !== answer)
    const distractors = sameCategory.length ? sameCategory : allowed.filter(entry => entry[1] !== answer)
    return { category, answer, alias, symbols, hint, options: shuffle([answer, ...shuffle(distractors, random).slice(0, 3).map(entry => entry[1])], random) }
  })
}

export function acceptsEmojiAnswer(round: { answer: string; alias: string }, value: string) {
  return [round.answer, round.alias].some(answer => normalizeAnswer(answer) === normalizeAnswer(value))
}
