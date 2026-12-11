import type { GameId } from '../catalog'
import { films } from '../films'
import { questions, randomFrom, shuffle, type Question } from '../engine'
import { characters, characterPool, tierFor, type Difficulty } from './catalogue'
import { emojiRounds } from './emoji'

export const locations = [
  ['Asgard', 'Thor', 'Reino de Odín al que se llega por el Bifröst.', 0],
  ['Wakanda', 'Black Panther', 'País que protege sus reservas de vibranium.', 0],
  ['Xandar', 'Guardians of the Galaxy', 'Mundo donde está la sede de los Nova Corps.', 2],
  ['Knowhere', 'Guardians of the Galaxy', 'Asentamiento dentro de la cabeza de un Celestial.', 2],
  ['Sakaar', 'Thor: Ragnarok', 'Planeta donde el Gran Maestro organiza combates.', 1],
  ['Kamar-Taj', 'Doctor Strange', 'Centro de aprendizaje de los Maestros de las Artes Místicas.', 1],
  ['Vormir', 'Avengers: Infinity War', 'Planeta donde se esconde la Gema del Alma.', 3],
] as const

export const credits = [
  ['Iron Man', 'Nick Fury visita a Tony Stark para hablarle de la Iniciativa Vengadores.', 0],
  ['Thor', 'Nick Fury le muestra el Teseracto a Erik Selvig.', 1],
  ['The Avengers', 'El equipo come shawarma después de la batalla.', 0],
  ['Iron Man 3', 'Bruce Banner escucha a Tony Stark relatar lo ocurrido, pero se queda dormido.', 1],
  ['Guardians of the Galaxy', 'Howard el Pato aparece entre los restos de la colección.', 2],
  ['Thor: The Dark World', 'Sif y Volstagg entregan el Éter al Coleccionista.', 3],
  ['Captain Marvel', 'Goose expulsa el Teseracto en la oficina de Fury.', 2],
  ['Spider-Man: Homecoming', 'El Capitán América da una lección sobre la paciencia.', 3],
] as const

const dialogues = [
  ['Iron Man', '¿Quién revela públicamente su propia identidad al final de Iron Man?', 'Iron Man', 0],
  ['The Avengers', '¿Quién propone ir a comer shawarma tras la Batalla de Nueva York?', 'Iron Man', 1],
  ['The Avengers', '¿Quién exige que la multitud se arrodille durante la escena de Stuttgart?', 'Loki', 1],
  ['Iron Man', '¿Quién presenta la Iniciativa Vengadores en la escena tras los créditos?', 'Nick Fury', 2],
  ['Thor', '¿Quién usa el Teseracto para proponer una colaboración a Erik Selvig?', 'Nick Fury', 3],
  ['Thor: The Dark World', '¿A quién explican Sif y Volstagg que no quieren reunir dos gemas en Asgard?', 'El Coleccionista', 3],
] as const

const lineups = [
  { title: 'Vengadores en la Batalla de Nueva York', names: ['Iron Man', 'Hulk', 'Black Widow', 'Captain America', 'Thor', 'Hawkeye'] },
  { title: 'Guardianes en la primera película del equipo', names: ['Star-Lord', 'Gamora', 'Rocket', 'Groot', 'Drax'] },
]

export const contentGames = new Set<GameId>(['cast', 'missing-hero', 'movie-link', 'quotes', 'locations', 'post-credits', 'endgame'])

export function contentRounds(game: GameId, seed: string, difficulty: Difficulty): Question[] {
  const random = randomFrom(seed)
  const tier = tierFor(difficulty)
  const charNames = characters.map(item => item.name)
  const filmNames = films.map(([name]) => name)
  const build = (prompt: string, answer: string, choices: readonly string[], forbidden: readonly string[] = []) => {
    const distractors = [...new Set(choices)].filter(choice => choice !== answer && !forbidden.includes(choice))
    const count = tier === 0 ? 2 : tier === 3 ? 5 : 3
    return { prompt, answer, options: shuffle([answer, ...shuffle(distractors, random).slice(0, count)], random) }
  }
  const prioritize = <T>(items: readonly T[], rank: (item: T) => number) => shuffle(items, random)
    .sort((left, right) => Math.abs(rank(left) - tier) - Math.abs(rank(right) - tier)).slice(0, 5)

  switch (game) {
    case 'cast':
      return shuffle(characterPool(difficulty), random).slice(0, 5).map(character =>
        build(`¿A quién interpretó ${character.actor} en ${character.debut}?`, character.name, charNames))
    case 'missing-hero':
      return shuffle(lineups.flatMap(lineup => lineup.names.map(answer => ({ ...lineup, answer }))), random).slice(0, 5).map(item =>
        build(`${item.title}: ${item.names.filter(name => name !== item.answer).join(', ')}. ¿Quién falta?`, item.answer, charNames, item.names))
    case 'movie-link': {
      const pairs = characterPool(difficulty).flatMap(one => characters.flatMap(two => {
        if (one.id === two.id || (characters.indexOf(two) < characters.indexOf(one) && characterPool(difficulty).includes(two))) return []
        const shared = one.works.filter(work => two.works.includes(work))
        return shared.length ? [{ one, two, shared }] : []
      }))
      return shuffle(pairs, random).slice(0, 5).map(({ one, two, shared }) =>
        build(`¿Qué película aparece en las dos fichas de ${one.name} y ${two.name}?`, shared[0], filmNames.filter(title => !one.works.includes(title) && !two.works.includes(title)), shared))
    }
    case 'quotes':
      return prioritize(dialogues, item => item[3]).map(([, prompt, answer]) => build(prompt, answer, charNames))
    case 'locations':
      return prioritize(locations, item => item[3]).map(([answer, , description]) =>
        build(`¿Qué lugar es? ${description}`, answer, locations.map(item => item[0])))
    case 'post-credits':
      return prioritize(credits, item => item[2]).map(([answer, scene]) =>
        build(`¿En qué película aparece esta escena de créditos? ${scene}`, answer, filmNames))
    case 'endgame': {
      const emoji = emojiRounds(seed, difficulty)[0]
      return shuffle([
        questions('higher-lower', random)[0],
        questions('true-false', random)[0],
        contentRounds('cast', seed, difficulty)[0],
        contentRounds('locations', seed, difficulty)[0],
        { prompt: `${emoji.category}: ${emoji.symbols.join(' ')}`, answer: emoji.answer, options: emoji.options },
      ], random)
    }
    default:
      return []
  }
}
