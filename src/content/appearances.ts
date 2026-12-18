import { characters } from './catalogue.ts'

// Apariciones, cameos incluidos, en las películas de las fases 1 a 3. Solo sirve para que
// «¿en qué título salen ambos?» nunca ofrezca como opción falsa una que también sería correcta.
const cast: Record<string, string> = {
  'Iron Man': 'iron-man war-machine pepper-potts obadiah-stane phil-coulson nick-fury',
  'The Incredible Hulk': 'hulk iron-man',
  'Iron Man 2': 'iron-man war-machine pepper-potts whiplash black-widow nick-fury phil-coulson',
  Thor: 'thor loki odin heimdall phil-coulson hawkeye nick-fury',
  'Captain America: The First Avenger': 'captain-america red-skull winter-soldier peggy-carter nick-fury',
  'The Avengers': 'iron-man hulk black-widow captain-america thor loki hawkeye nick-fury phil-coulson pepper-potts',
  'Iron Man 3': 'iron-man war-machine pepper-potts aldrich-killian hulk',
  'Thor: The Dark World': 'thor loki odin heimdall malekith captain-america',
  'Captain America: The Winter Soldier': 'captain-america black-widow nick-fury falcon winter-soldier sharon-carter peggy-carter',
  'Guardians of the Galaxy': 'star-lord gamora rocket groot drax nebula ronan yondu',
  'Avengers: Age of Ultron': 'iron-man hulk black-widow captain-america thor hawkeye nick-fury ultron vision war-machine falcon peggy-carter heimdall ulysses-klaue',
  'Ant-Man': 'ant-man hank-pym wasp yellowjacket falcon peggy-carter winter-soldier captain-america',
  'Captain America: Civil War': 'iron-man captain-america black-widow hawkeye war-machine falcon winter-soldier vision black-panther spider-man ant-man zemo sharon-carter',
  'Doctor Strange': 'doctor-strange wong ancient-one mordo kaecilius thor',
  'Guardians of the Galaxy Vol. 2': 'star-lord gamora rocket groot drax nebula mantis ego yondu adam-warlock',
  'Spider-Man: Homecoming': 'spider-man vulture mj ned-leeds iron-man captain-america pepper-potts',
  'Thor: Ragnarok': 'thor loki hulk hela valkyrie korg grandmaster odin heimdall doctor-strange black-widow',
  'Black Panther': 'black-panther shuri okoye nakia killmonger mbaku ulysses-klaue winter-soldier',
  'Avengers: Infinity War': 'iron-man thor hulk loki captain-america black-widow doctor-strange wong spider-man black-panther star-lord gamora rocket groot drax nebula mantis vision war-machine falcon winter-soldier okoye shuri mbaku heimdall nick-fury pepper-potts ned-leeds red-skull',
  'Ant-Man and the Wasp': 'ant-man wasp hank-pym ghost',
  'Captain Marvel': 'captain-marvel nick-fury phil-coulson ronan yon-rogg captain-america black-widow hulk war-machine',
  'Avengers: Endgame': characters.filter(item => item.year <= 2019).map(item => item.id).join(' '),
  'Spider-Man: Far From Home': 'spider-man mysterio mj ned-leeds nick-fury iron-man',
}
export const appearsIn = (film: string, id: string) => (cast[film] ?? '').split(' ').includes(id)
