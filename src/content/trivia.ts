import type { GameId } from '../catalog'
import { allFilms, getScope, inScope, need, scopedCharacters, scopedFilms } from './scope'
import { questions, randomFrom, shuffle, type Question } from '../engine'
import { characters, characterPool, givesAwayActor, tierFor, type Difficulty } from './catalogue'
import { emojiRounds } from './emoji'
import { quizRounds } from './quiz'
import { connectionGroups } from './connections'
import { appearsIn } from './appearances'
import { roster } from './roster'

export const locations = [
  ['Asgard', 'Thor', 'Reino de Odín al que se llega por el Bifröst.', 0],
  ['Wakanda', 'Black Panther', 'País que protege sus reservas de vibranium.', 0],
  ['Xandar', 'Guardians of the Galaxy', 'Mundo donde está la sede de los Nova Corps.', 2],
  ['Knowhere', 'Guardians of the Galaxy', 'Asentamiento dentro de la cabeza de un Celestial.', 2],
  ['Sakaar', 'Thor: Ragnarok', 'Planeta donde el Gran Maestro organiza combates.', 1],
  ['Kamar-Taj', 'Doctor Strange', 'Centro de aprendizaje de los Maestros de las Artes Místicas.', 1],
  ['Vormir', 'Avengers: Infinity War', 'Planeta donde se esconde la Gema del Alma.', 3],
  ['Sokovia', 'Avengers: Age of Ultron', 'País europeo cuya capital Ultrón eleva por los aires.', 0],
  ['Jotunheim', 'Thor', 'Mundo helado de los gigantes, donde nació Loki.', 1],
  ['Titán', 'Avengers: Infinity War', 'Mundo en ruinas del que procede Thanos.', 1],
  ['Nidavellir', 'Avengers: Infinity War', 'Forja de los enanos donde se crea Stormbreaker.', 2],
  ['Morag', 'Guardians of the Galaxy', 'Planeta abandonado donde Quill encuentra el Orbe.', 3],
  ['Ta Lo', 'Shang-Chi and the Legend of the Ten Rings', 'Aldea oculta de la que procede la madre de Shang-Chi.', 2],
  ['Talokan', 'Black Panther: Wakanda Forever', 'Ciudad submarina gobernada por Namor.', 1],
  ['Westview', 'WandaVision', 'Pueblo que Wanda envuelve en una realidad de comedia televisiva.', 0],
  ['Ego', 'Guardians of the Galaxy Vol. 2', 'Planeta que es a la vez el padre de Peter Quill.', 1],
  ['Hala', 'Captain Marvel', 'Capital del imperio Kree.', 3],
  ['El Reino Cuántico', 'Ant-Man and the Wasp', 'Dimensión microscópica donde Janet quedó atrapada.', 0],
  ['La Balsa', 'Captain America: Civil War', 'Prisión en mitad del océano para los héroes que rompen los Acuerdos.', 2],
  ['Contraxia', 'Guardians of the Galaxy Vol. 2', 'Mundo nevado de bares donde los Saqueadores se divierten.', 3],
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
  ['Iron Man 2', 'Coulson informa de un hallazgo en un cráter de Nuevo México: un martillo.', 1],
  ['Captain America: The Winter Soldier', 'El barón Strucker muestra a dos gemelos con poderes.', 1],
  ['Avengers: Age of Ultron', 'Thanos se pone un guantelete y decide actuar por sí mismo.', 0],
  ['Ant-Man', 'Hank Pym enseña a Hope un prototipo del traje de Avispa.', 1],
  ['Captain America: Civil War', 'Bucky decide volver a la criogenia en Wakanda.', 2],
  ['Doctor Strange', 'Mordo arrebata la magia a un hombre y concluye que hay demasiados hechiceros.', 3],
  ['Guardians of the Galaxy Vol. 2', 'Ayesha presenta una cápsula de la que saldrá Adam.', 2],
  ['Thor: Ragnarok', 'Una nave gigantesca intercepta a los refugiados de Asgard.', 0],
  ['Black Panther', 'Bucky, al que llaman Lobo Blanco, conversa con Shuri.', 1],
  ['Ant-Man and the Wasp', 'Scott queda atrapado en el Reino Cuántico mientras sus aliados se desvanecen.', 1],
  ['Avengers: Infinity War', 'Fury envía una señal justo antes de desintegrarse.', 0],
  ['Spider-Man: Far From Home', 'Dos Skrulls resultan haber estado suplantando a Fury y a Maria Hill.', 2],
] as const

const dialogues = [
  ['Iron Man', '¿Quién revela públicamente su propia identidad al final de Iron Man?', 'Iron Man', 0],
  ['The Avengers', '¿Quién propone ir a comer shawarma tras la Batalla de Nueva York?', 'Iron Man', 1],
  ['The Avengers', '¿Quién exige que la multitud se arrodille durante la escena de Stuttgart?', 'Loki', 1],
  ['Iron Man', '¿Quién presenta la Iniciativa Vengadores en la escena tras los créditos?', 'Nick Fury', 2],
  ['Thor', '¿Quién usa el Teseracto para proponer una colaboración a Erik Selvig?', 'Nick Fury', 3],
  ['Thor: The Dark World', '¿A quién explican Sif y Volstagg que no quieren reunir dos gemas en Asgard?', 'El Coleccionista', 3],
  ['Avengers: Endgame', '¿Quién afirma ser Iron Man justo antes de su último chasquido?', 'Iron Man', 0],
  ['The Avengers', '¿Quién confiesa que su secreto es estar siempre enfadado?', 'Hulk', 0],
  ['Guardians of the Galaxy', '¿Quién repite una única frase para presentarse, hasta que al final habla en plural?', 'Groot', 0],
  ['Captain America: The First Avenger', '¿Quién insiste en que puede aguantar así todo el día?', 'Captain America', 1],
  ['Avengers: Endgame', '¿Quién dice «Yo soy inevitable» justo antes de chasquear los dedos?', 'Thanos', 1],
  ['Black Panther', '¿Quién pide que lo entierren en el océano, como a sus antepasados?', 'Killmonger', 2],
  ['Spider-Man: Homecoming', '¿Quién recuerda a Peter que si no es nada sin el traje, no debería tenerlo?', 'Iron Man', 2],
  ['Doctor Strange', '¿Quién se presenta una y otra vez ante Dormammu para negociar?', 'Doctor Strange', 0],
  ['Ant-Man and the Wasp', '¿Quién narra las historias atropellando las voces de todos los implicados?', 'Luis', 2],
  ['Thor: Ragnarok', '¿Quién celebra que Hulk es un amigo del trabajo?', 'Thor', 1],
  ['Captain Marvel', '¿Quién descubre que no tiene que demostrar nada a su antiguo mentor?', 'Captain Marvel', 3],
  ['Black Widow', '¿Quién se burla de la pose de aterrizaje de su hermana?', 'Yelena Belova', 2],
] as const

const lineups = [
  { title: 'Vengadores en la Batalla de Nueva York', names: ['Iron Man', 'Hulk', 'Black Widow', 'Captain America', 'Thor', 'Hawkeye'] },
  { title: 'Guardianes en la primera película del equipo', names: ['Star-Lord', 'Gamora', 'Rocket', 'Groot', 'Drax'] },
  { title: 'Protagonistas de Black Widow', names: ['Black Widow', 'Yelena Belova', 'Red Guardian', 'Taskmaster'] },
  { title: 'Defensores de Wakanda en Infinity War', names: ['Black Panther', 'Okoye', 'M’Baku', 'Captain America', 'Falcon'], also: ['Black Widow', 'War Machine', 'Hulk', 'Winter Soldier', 'Vision', 'Shuri', 'Thor', 'Rocket', 'Groot', 'Scarlet Witch'] },
  { title: 'Héroes en Titán contra Thanos', names: ['Iron Man', 'Spider-Man', 'Doctor Strange', 'Star-Lord', 'Drax', 'Mantis', 'Nebula'] },
  { title: 'Quienes preparan el golpe en Ant-Man', names: ['Ant-Man', 'Hank Pym', 'Wasp'] },
  { title: 'Bando de Tony en el aeropuerto de Civil War', names: ['Iron Man', 'War Machine', 'Black Widow', 'Black Panther', 'Vision', 'Spider-Man'] },
  { title: 'Bando de Steve en el aeropuerto de Civil War', names: ['Captain America', 'Winter Soldier', 'Falcon', 'Hawkeye', 'Ant-Man'], also: ['Scarlet Witch'] },
  { title: 'Amigos de Peter en Far From Home y No Way Home', names: ['Spider-Man', 'MJ', 'Ned Leeds'], also: ['Happy Hogan', 'Tía May'] },
  { title: 'Protagonistas de Eternals', names: ['Sersi', 'Ikaris', 'Thena'], also: ['Ajak', 'Druig', 'Gilgamesh', 'Kingo', 'Makkari', 'Phastos', 'Sprite'] },
]

export const contentGames = new Set<GameId>(['impostor', 'cast', 'missing-hero', 'movie-link', 'quotes', 'locations', 'post-credits', 'endgame'])

export function contentRounds(game: GameId, seed: string, difficulty: Difficulty): Question[] {
  const random = randomFrom(seed)
  const tier = tierFor(difficulty)
  const seen = scopedCharacters()
  const pool = characterPool(difficulty).filter(item => inScope(item.debut))
  // Las opciones falsas salen de lo visto; si no bastan, de todo el catálogo.
  const charNames = (seen.length >= 6 ? seen : characters).map(item => item.name)
  const filmNames = (scopedFilms().length >= 6 ? scopedFilms() : [...scopedFilms(), ...allFilms]).map(([name]) => name)
  // `near` son las opciones falsas creíbles, por orden de preferencia; `choices` solo completa lo que falte.
  const build = (prompt: string, answer: string, choices: readonly string[], forbidden: readonly string[] = [], near: readonly (readonly string[])[] = []) => {
    const distractors = [...new Set([...near, choices].flatMap(list => shuffle(list, random)))]
      .filter(choice => choice !== answer && !forbidden.includes(choice))
    const count = tier === 0 ? 2 : tier === 3 ? 5 : 3
    return { prompt, answer, options: shuffle([answer, ...distractors.slice(0, count)], random) }
  }
  const castOf = (title: string) => roster.filter(item => item.works.includes(title)).map(item => item.name)
  const prioritize = <T>(items: readonly T[], rank: (item: T) => number) => need(shuffle(items, random)
    .sort((left, right) => Math.abs(rank(left) - tier) - Math.abs(rank(right) - tier)).slice(0, 5), 3)

  switch (game) {
    case 'impostor':
      return need(shuffle(!getScope() ? connectionGroups : connectionGroups
        .map(group => ({ title: group.title, members: group.members.filter(member => seen.some(item => item.name === member)) }))
        .filter(group => group.members.length >= 3), random).slice(0, 5), 2).map(group => {
        const inside = shuffle(group.members, random).slice(0, 3)
        const outsiders = connectionGroups.flatMap(other => other.members).filter(member => !group.members.includes(member))
        const answer = outsiders[Math.floor(random() * outsiders.length)]
        return { prompt: `¿Cuál de estos no pertenece al grupo «${group.title}»?`, answer, options: shuffle([answer, ...inside], random) }
      })
    case 'cast':
      return need(shuffle((pool.length >= 5 ? pool : seen).filter(item => !givesAwayActor(item.name)), random).slice(0, 5), 3).map(character => {
        // Todas las opciones salen en esa película (primero las del mismo género); si no llegan, de otras obras del personaje.
        const film = castOf(character.debut)
        const sameGender = film.filter(name => characters.some(other => other.name === name && other.gender === character.gender))
        return build(`¿A qué personaje dio vida ${character.actor} en «${character.debut}»?`, character.name, charNames,
          characters.filter(other => other.actor === character.actor).map(other => other.name),
          [sameGender, film, character.works.flatMap(castOf)])
      })
    case 'missing-hero':
      return need(shuffle(lineups.filter(lineup => !getScope() || lineup.names.every(name => seen.some(item => item.name === name)))
        .flatMap(lineup => lineup.names.map(answer => ({ ...lineup, answer }))), random).slice(0, 5), 3).map(item => {
        // Las opciones falsas salen de la película en la que coinciden más miembros de la alineación.
        const found = roster.filter(other => item.names.includes(other.name)).flatMap(other => other.works)
        const times = (title: string) => found.filter(value => value === title).length
        const most = Math.max(0, ...found.map(times))
        return build(`${item.title}. Ya están ${item.names.filter(name => name !== item.answer).join(', ')}. ¿Quién falta?`, item.answer, charNames,
          [...item.names, ...('also' in item && item.also ? item.also : [])], [[...new Set(found.filter(title => times(title) === most))].flatMap(castOf)])
      })
    case 'movie-link': {
      const source = pool.length >= 5 ? pool : seen
      const pairs = source.flatMap(one => seen.flatMap(two => {
        if (one.id === two.id || (characters.indexOf(two) < characters.indexOf(one) && source.includes(two))) return []
        const shared = one.works.filter(work => two.works.includes(work) && inScope(work))
        return shared.length ? [{ one, two, shared }] : []
      }))
      return need(shuffle(pairs, random).slice(0, 5), 3).map(({ one, two, shared }) =>
        build(`¿En cuál de estos títulos salen tanto ${one.name} como ${two.name}?`, shared[0], filmNames.filter(title => !(one.works.includes(title) || appearsIn(title, one.id)) || !(two.works.includes(title) || appearsIn(title, two.id))), shared))
    }
    case 'quotes':
      return prioritize(dialogues.filter(item => inScope(item[0])), item => item[3]).map(([film, prompt, answer]) => build(prompt, answer, charNames, [], [castOf(film)]))
    case 'locations':
      return prioritize(locations.filter(item => inScope(item[1])), item => item[3]).map(([answer, , description]) =>
        build(`¿Qué lugar es? ${description}`, answer, locations.map(item => item[0])))
    case 'post-credits':
      return prioritize(credits.filter(item => inScope(item[0])), item => item[2]).map(([answer, scene]) =>
        build(`¿En qué película aparece esta escena de créditos? ${scene}`, answer, filmNames))
    case 'endgame': {
      const attempt = (build: () => Question | undefined) => { try { return build() } catch { return undefined } }
      return need(shuffle([
        attempt(() => questions('higher-lower', random)[0]),
        attempt(() => questions('true-false', random)[0]),
        attempt(() => contentRounds('cast', seed, difficulty)[0]),
        attempt(() => contentRounds('locations', seed, difficulty)[0]),
        attempt(() => quizRounds(seed, difficulty, getScope())[0]),
        attempt(() => {
          const emoji = emojiRounds(seed, difficulty, getScope())[0]
          return emoji && { prompt: `${emoji.category}: ${emoji.symbols.join(' ')}`, answer: emoji.answer, options: emoji.options }
        }),
      ].filter((item): item is Question => !!item), random).slice(0, 5), 3)
    }
    default:
      return []
  }
}
