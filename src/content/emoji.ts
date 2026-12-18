import { normalizeAnswer, tierFor, type Difficulty } from './catalogue'
import { randomFrom, shuffle } from '../engine'

export const entries = [
  ['Equipo', 'Vengadores', 'Avengers', ['🛡️','🔨','🦾','🏹','🗽'], 'Defienden Nueva York en la fase 1.', 0],
  ['Equipo', 'Guardianes de la Galaxia', 'Guardians of the Galaxy', ['🦝','🌳','🎧','🚀','👥'], 'El grupo de Peter Quill.', 1],
  ['Equipo', 'S.H.I.E.L.D.', 'SHIELD', ['🦅','🕵️','👁️','🚁'], 'Agencia dirigida por Nick Fury en The Avengers.', 2],
  ['Acontecimiento', 'Incidente de Stuttgart', 'Enfrentamiento en Stuttgart', ['🇩🇪','🐍','🧎','🛡️'], 'Loki exige que la multitud se arrodille.', 3],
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
  ['Equipo', 'Nova Corps', 'Cuerpo Nova', ['🌟', '🛂', '🪐', '🚓'], 'El equipo tiene su sede en Xandar.', 3],
  ['Personaje', 'Kate Bishop', 'Kate', ['🏹', '💜', '🐕', '🎄'], 'Se convierte en la aliada de Clint Barton.', 2],
  ['Personaje', 'Ant-Man', 'Scott Lang', ['🐜', '📏', '🔌'], 'Cambia de tamaño con partículas Pym.', 0],
  ['Personaje', 'Wanda Maximoff', 'Scarlet Witch', ['🔴', '🧙‍♀️', '👬'], 'Creó una realidad de comedia en Westview.', 1],
  ['Personaje', 'Vision', 'Visión', ['🤖', '💛', '👻'], 'Atraviesa paredes y lleva una gema en la frente.', 1],
  ['Personaje', 'Nebula', 'Nébula', ['🔵', '🦾', '👭'], 'Hija de Thanos y hermana de Gamora.', 1],
  ['Personaje', 'Winter Soldier', 'Bucky Barnes', ['❄️', '🦾', '⭐'], 'El amigo de Steve con brazo metálico.', 1],
  ['Personaje', 'Shuri', 'Princesa Shuri', ['👩🏿‍🔬', '🐾', '👑'], 'Ingeniera de la familia real de Wakanda.', 2],
  ['Personaje', 'Loki', 'Loki Laufeyson', ['🐍', '👑', '🎭'], 'El dios del engaño.', 0],
  ['Personaje', 'Ultron', 'Ultrón', ['🤖', '🌍', '☠️'], 'La inteligencia que quiso salvar el mundo acabando con la humanidad.', 2],
  ['Personaje', 'Mantis', 'Mantis de Ego', ['🐛', '✋', '😴'], 'Siente y altera emociones al tocar.', 2],
  ['Personaje', 'Hela', 'Diosa de la Muerte', ['💀', '🗡️', '🦌'], 'Destroza un martillo con la mano.', 1],
  ['Personaje', 'Mysterio', 'Quentin Beck', ['🐟', '🔮', '🚁'], 'Un fraude montado con drones.', 2],
  ['Personaje', 'Yelena Belova', 'Yelena', ['🕷️', '👱‍♀️', '🦺'], 'Viuda entrenada en la Sala Roja, con un chaleco lleno de bolsillos.', 2],
  ['Película', 'Thor: Ragnarok', 'Ragnarok', ['⚡', '🏟️', '🔥'], 'Un combate de gladiadores y el fin de Asgard.', 1],
  ['Película', 'Captain America: Civil War', 'Civil War', ['🛡️', '⚔️', '🦾'], 'El equipo se divide por unos acuerdos.', 1],
  ['Película', 'Iron Man 3', 'Iron Man Tres', ['🎄', '🔥', '🦾'], 'Una Navidad con el Mandarín.', 3],
  ['Película', 'Captain Marvel', 'Capitana Marvel', ['✈️', '🐈', '💥'], 'Los años noventa y un gato poco corriente.', 1],
  ['Película', 'Eternals', 'Eternos', ['🗿', '🌋', '⏳'], 'Inmortales que llevan milenios en la Tierra.', 2],
  ['Película', 'Shang-Chi and the Legend of the Ten Rings', 'Shang-Chi', ['💍', '🐉', '🥋'], 'Un hijo se enfrenta a las armas de su padre.', 1],
  ['Serie', 'Ms. Marvel', 'Kamala Khan', ['📿', '✨', '🕌'], 'Una adolescente de Jersey City estrena poderes.', 2],
  ['Serie', 'She-Hulk: Attorney at Law', 'She-Hulk', ['⚖️', '💚', '👩‍💼'], 'Una abogada de color verde.', 2],
  ['Serie', 'The Falcon and the Winter Soldier', 'Falcon y el Soldado de Invierno', ['🦅', '❄️', '🛡️'], 'Dos aliados y la herencia de un escudo.', 1],
  ['Serie', 'Secret Invasion', 'Invasión secreta', ['👽', '🎭', '🕵️'], 'Fury y los cambiaformas.', 3],
  ['Equipo', 'Dora Milaje', 'Las Dora Milaje', ['👩🏿‍🦲', '🔱', '👑'], 'La guardia real de Wakanda.', 2],
  ['Equipo', 'Eternos', 'Eternals', ['🔟', '♾️', '🛸'], 'Protegen a la Tierra de los Desviantes.', 2],
  ['Equipo', 'HYDRA', 'Hidra', ['🐙', '💀', '🧪'], 'Corta una cabeza y saldrán dos.', 1],
  ['Acontecimiento', 'Batalla de Sokovia', 'Battle of Sokovia', ['🏙️', '⬆️', '🤖'], 'Una ciudad entera se eleva.', 1],
  ['Acontecimiento', 'La Batalla del aeropuerto', 'Pelea del aeropuerto', ['✈️', '🛡️', '🐜'], 'Los héroes luchan entre sí en Alemania.', 2],
  ['Acontecimiento', 'El Atraco del Tiempo', 'Time Heist', ['⏰', '💎', '🚐'], 'Viajes al pasado para recuperar las Gemas.', 1],
] as const

const evidence: Record<string, string> = {
  'Ant-Man': 'Ant-Man',
  'Wanda Maximoff': 'WandaVision',
  'Vision': 'Avengers: Age of Ultron',
  'Nebula': 'Guardians of the Galaxy',
  'Winter Soldier': 'Captain America: The Winter Soldier',
  'Shuri': 'Black Panther',
  'Loki': 'Thor',
  'Ultron': 'Avengers: Age of Ultron',
  'Mantis': 'Guardians of the Galaxy Vol. 2',
  'Hela': 'Thor: Ragnarok',
  'Mysterio': 'Spider-Man: Far From Home',
  'Yelena Belova': 'Black Widow',
  'Thor: Ragnarok': 'Thor: Ragnarok',
  'Captain America: Civil War': 'Captain America: Civil War',
  'Iron Man 3': 'Iron Man 3',
  'Captain Marvel': 'Captain Marvel',
  'Eternals': 'Eternals',
  'Shang-Chi and the Legend of the Ten Rings': 'Shang-Chi and the Legend of the Ten Rings',
  'Ms. Marvel': 'Ms. Marvel',
  'She-Hulk: Attorney at Law': 'She-Hulk: Attorney at Law',
  'The Falcon and the Winter Soldier': 'The Falcon and the Winter Soldier',
  'Secret Invasion': 'Secret Invasion',
  'Dora Milaje': 'Black Panther',
  'Eternos': 'Eternals',
  'HYDRA': 'Captain America: The First Avenger',
  'Batalla de Sokovia': 'Avengers: Age of Ultron',
  'La Batalla del aeropuerto': 'Captain America: Civil War',
  'El Atraco del Tiempo': 'Avengers: Endgame',
  Vengadores:'The Avengers', 'Guardianes de la Galaxia':'Guardians of the Galaxy',
  'S.H.I.E.L.D.':'The Avengers', 'Incidente de Stuttgart':'The Avengers',
  'Spider-Man': 'Captain America: Civil War', Thor: 'Thor', 'Iron Man': 'Iron Man',
  Rocket: 'Guardians of the Galaxy', 'Black Panther': 'Black Panther',
  'Guardians of the Galaxy': 'Guardians of the Galaxy', 'Doctor Strange': 'Doctor Strange',
  'Spider-Man: No Way Home': 'Spider-Man: No Way Home', WandaVision: 'WandaVision', Hawkeye: 'Hawkeye',
  'Moon Knight': 'Moon Knight', 'Agatha All Along': 'Agatha All Along',
  'Batalla de Nueva York': 'The Avengers', 'El Chasquido': 'Avengers: Infinity War',
  'Batalla de Wakanda': 'Avengers: Infinity War', Drax: 'Guardians of the Galaxy',
  'Nova Corps': 'Guardians of the Galaxy', 'Kate Bishop': 'Hawkeye',
}

export function emojiRounds(seed: string, difficulty: Difficulty, watched?: ReadonlySet<string>) {
  const random = randomFrom(seed)
  const tier = tierFor(difficulty)
  const allowed = entries.filter(entry => !watched || watched.has(evidence[entry[1]]))
  const pool = allowed.filter(entry => tier === 0 ? entry[5] <= 1 : tier === 1 ? entry[5] <= 2 : entry[5] >= tier - 1)
  if (pool.length < 5 || allowed.length < 4) return []
  const shuffled = shuffle(pool, random)
  const selected: (typeof entries)[number][] = []
  const seenWorks = new Set<string>()
  const categoryCounts = new Map<string, number>()
  for (const categoryLimit of [2, 5]) {
    for (const entry of shuffled) {
      const count = categoryCounts.get(entry[0]) ?? 0
      if (selected.length >= 5 || seenWorks.has(evidence[entry[1]]) || count >= categoryLimit) continue
      selected.push(entry)
      seenWorks.add(evidence[entry[1]])
      categoryCounts.set(entry[0], count + 1)
    }
  }
  if (selected.length < 5) selected.push(...shuffled.filter(entry => !selected.includes(entry)).slice(0, 5 - selected.length))
  return selected.map(([category, answer, alias, symbols, hint]) => {
    const sameCategory = allowed.filter(entry => entry[0] === category && entry[1] !== answer)
    const otherCategories = allowed.filter(entry => entry[0] !== category)
    const distractors = [...shuffle(sameCategory, random), ...shuffle(otherCategories, random)].slice(0, 3)
    return { category, answer, alias, symbols, hint, work: evidence[answer], options: shuffle([answer, ...distractors.map(entry => entry[1])], random) }
  })
}

export function acceptsEmojiAnswer(round: { answer: string; alias: string }, value: string) {
  const extra: Record<string,string[]> = { 'Spider-Man':['Spiderman','Hombre Araña'], 'Iron Man':['Ironman','Hombre de Hierro'], Vengadores:['Los Vengadores','The Avengers'], 'Guardianes de la Galaxia':['Los Guardianes de la Galaxia'], 'El Chasquido':['Chasquido','The Snap'] }
  return [round.answer, round.alias,...(extra[round.answer] ?? [])].some(answer => normalizeAnswer(answer) === normalizeAnswer(value))
}
