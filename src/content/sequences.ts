import { randomFrom, shuffle } from '../engine.ts'
import { inScope, need, scopedFilms } from './scope.ts'

// Sucesos en el orden en que se ven dentro de una misma película; el orden no depende de fechas de estreno.
export const sequences: { work: string; events: string[] }[] = [
  { work: 'Iron Man', events: ['Tony presenta el misil Jericó', 'Capturan a Tony y construye la primera armadura', 'Tony prueba los propulsores en su taller', 'Tony descubre la traición de Stane', 'Tony declara en público que es Iron Man'] },
  { work: 'Captain America: The First Avenger', events: ['Erskine acepta a Steve en el programa', 'Steve recibe el suero', 'Steve rescata a Bucky y a otros prisioneros', 'Bucky cae del tren', 'Steve estrella el avión en el hielo'] },
  { work: 'Thor', events: ['Thor ataca Jotunheim', 'Odín lo destierra a la Tierra', 'Thor no consigue levantar el Mjolnir', 'Thor recupera el martillo al sacrificarse', 'Thor rompe el Bifröst'] },
  { work: 'The Avengers', events: ['Loki roba el Teseracto', 'Capturan a Loki en Stuttgart', 'Loki mata a Coulson', 'Se abre el portal sobre Nueva York', 'Tony lleva el misil a través del portal'] },
  { work: 'Captain America: The Winter Soldier', events: ['Atentan contra Fury', 'Steve es declarado fugitivo', 'Zola revela que HYDRA sigue viva', 'Steve reconoce a Bucky', 'Caen los helitransportes'] },
  { work: 'Guardians of the Galaxy', events: ['Quill roba el Orbe', 'Los encierran en la Kyln', 'Visitan al Coleccionista en Knowhere', 'Ronan se apodera de la gema', 'Peter distrae a Ronan bailando'] },
  { work: 'Avengers: Age of Ultron', events: ['Recuperan el cetro de Loki', 'Ultrón despierta', 'Hulk arrasa una ciudad y Tony usa la Hulkbuster', 'Nace Vision', 'Sokovia se eleva'] },
  { work: 'Captain America: Civil War', events: ['La misión de Lagos acaba mal', 'Se presentan los Acuerdos de Sokovia', 'Muere T’Chaka en Viena', 'Los dos bandos pelean en el aeropuerto', 'Zemo enseña a Tony el vídeo de 1991'] },
  { work: 'Doctor Strange', events: ['Strange sufre un accidente de coche', 'Strange llega a Kamar-Taj', 'Strange empieza a usar el Ojo de Agamotto', 'Muere la Anciana', 'Strange atrapa a Dormammu en un bucle temporal'] },
  { work: 'Thor: Ragnarok', events: ['Thor derrota a Surtur por primera vez', 'Hela destroza Mjolnir', 'Thor lucha contra Hulk en la arena', 'Escapan de Sakaar', 'Surtur destruye Asgard por completo'] },
  { work: 'Black Panther', events: ['T’Challa es coronado', 'Capturan a Klaue en Corea del Sur', 'Killmonger gana el combate ritual', 'M’Baku protege a T’Challa', 'T’Challa anuncia la apertura de Wakanda'] },
  { work: 'Avengers: Infinity War', events: ['Thanos ataca la nave de Asgard', 'Thor pone rumbo a Nidavellir', 'Thanos sacrifica a Gamora', 'Strange entrega la Gema del Tiempo', 'Thanos chasquea los dedos'] },
  { work: 'Avengers: Endgame', events: ['Thor mata a Thanos en su granja', 'Scott sale del Reino Cuántico', 'Natasha muere en Vormir', 'Hulk trae de vuelta a los desaparecidos', 'Tony hace el chasquido final'] },
  { work: 'Spider-Man: No Way Home', events: ['Se revela la identidad de Peter', 'El hechizo de Strange sale mal', 'Muere May', 'Llegan los otros dos Peter', 'El mundo olvida a Peter Parker'] },
  { work: 'Guardians of the Galaxy Vol. 3', events: ['Adam Warlock ataca Knowhere', 'Los Guardianes asaltan Orgocorp', 'Los Guardianes llegan a Contratierra', 'Rocket recupera la conciencia', 'Peter vuelve a la Tierra'] },
  { work: 'The Incredible Hulk', events: ['Banner se oculta en Brasil','El ejército lo encuentra en la fábrica','Hulk se enfrenta a las tropas en el campus','Blonsky se convierte en Abominación','Hulk derrota a la Abominación en Harlem'] },
  { work: 'Iron Man 2', events: ['Tony declara ante el Senado','Vanko ataca en Mónaco','Tony pelea con Rhodey en su fiesta','Tony crea un elemento nuevo','Atacan los drones en la Expo'] },
  { work: 'Iron Man 3', events: ['Destruyen la mansión de Tony','Tony acaba en un pueblo de Tennessee','Tony descubre que el Mandarín es un actor','Llegan todas las armaduras de Tony','Tony se opera para quitarse la metralla'] },
  { work: 'Thor: The Dark World', events: ['Jane encuentra el Éter','Muere Frigga','Thor libera a Loki','Loki finge su muerte','Thor derrota a Malekith en Greenwich'] },
  { work: 'Ant-Man', events: ['Scott sale de prisión','Scott roba el traje en casa de Pym','Scott aprende a controlar a las hormigas','Scott se enfrenta a Falcon','Scott entra en el Reino Cuántico para vencer a Cross'] },
  { work: 'Guardians of the Galaxy Vol. 2', events: ['Rocket roba las baterías','Aparece Ego','Yondu sufre un motín','Ego revela lo que hizo a la madre de Peter','Yondu muere salvando a Peter'] },
  { work: 'Spider-Man: Homecoming', events: ['Toomes pierde su contrato','Peter salva a sus compañeros en Washington','El ferri se parte en dos','Peter descubre quién es el padre de Liz','Peter detiene a Toomes en la playa'] },
  { work: 'Captain Marvel', events: ['Vers cae en la Tierra','Carol conoce a Fury','Carol descubre su pasado como piloto','Carol descubre que los Skrulls son refugiados','Carol ahuyenta la flota de Ronan'] },
  { work: 'Spider-Man: Far From Home', events: ['Peter viaja a Europa de excursión','Aparece Mysterio en Venecia','Peter entrega las gafas E.D.I.T.H. a Mysterio','MJ ayuda a descubrir el engaño','Se revela la identidad de Peter'] },
  { work: 'Black Widow', events: ['La familia huye de Ohio','Natasha se refugia en Noruega','Se reencuentra con Yelena en Budapest','Liberan a Alexei de la prisión','Cae la Sala Roja'] },
  { work: 'Shang-Chi and the Legend of the Ten Rings', events: ['Atacan a Shaun en un autobús','Pelea en el club de Macao','Wenwu los lleva a su complejo','Llegan a Ta Lo','Shang-Chi recibe los anillos'] },
]

// Tres de cada cuatro partidas ordenan sucesos de la historia; el resto, fechas de estreno.
export function timelineRound(seed: string) {
  const random = randomFrom('timeline:' + seed)
  const stories = sequences.filter(item => inScope(item.work))
  const seenFilms = scopedFilms()
  const roll = random()
  const release = !stories.length || (roll < 0.25 && seenFilms.length >= 4)
  if (release) need([...seenFilms], 4)
  const sequence = stories.length ? stories[Math.floor(random() * stories.length)] : sequences[0]
  const order: string[] = release
    ? shuffle(seenFilms, random).slice(0, 8).sort((a, b) => a[1].localeCompare(b[1])).map(([title]) => title)
    : sequence.events
  const start = shuffle(order, random)
  // Nunca se entrega ya resuelta.
  if (start.every((item, index) => item === order[index])) start.reverse()
  return { release, work: sequence.work, order, start }
}
