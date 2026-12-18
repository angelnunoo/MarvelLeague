import { randomFrom, shuffle } from '../engine.ts'
import { characters } from './catalogue.ts'
import { getScope, inScope, NotEnough } from './scope.ts'

// Cada grupo enumera todos sus miembros conocidos, para descartar tableros con dos agrupaciones posibles.
export const connectionGroups: { title: string; members: string[] }[] = [
  { title: 'Guardianes de la Galaxia', members: ['Star-Lord', 'Gamora', 'Drax', 'Rocket', 'Groot', 'Mantis', 'Nebula', 'Adam Warlock'] },
  { title: 'Vengadores de 2012', members: ['Iron Man', 'Captain America', 'Thor', 'Hulk', 'Black Widow', 'Hawkeye'] },
  { title: 'Personajes de Wakanda', members: ['Black Panther', 'Shuri', 'Okoye', 'Nakia', 'M’Baku', 'Killmonger'] },
  { title: 'Maestros de las artes místicas', members: ['Doctor Strange', 'Wong', 'Ancient One', 'Mordo', 'Kaecilius'] },
  { title: 'Personajes de Asgard', members: ['Thor', 'Loki', 'Odin', 'Heimdall', 'Hela', 'Valkyrie'] },
  { title: 'Villano principal de una película de Iron Man', members: ['Obadiah Stane', 'Whiplash', 'Aldrich Killian', 'Justin Hammer'] },
  { title: 'Eternos', members: ['Sersi', 'Ikaris', 'Thena', 'Kingo', 'Ajak'] },
  { title: 'Gemas del Infinito', members: ['Gema del Tiempo', 'Gema de la Mente', 'Gema del Alma', 'Gema del Poder', 'Gema de la Realidad', 'Gema del Espacio'] },
  { title: 'Armas y artefactos para empuñar', members: ['Mjolnir', 'Stormbreaker', 'Gungnir', 'El escudo del Capitán América', 'El cetro de Loki'] },
  { title: 'Planetas y mundos', members: ['Xandar', 'Vormir', 'Sakaar', 'Titán', 'Jotunheim', 'Morag'] },
  { title: 'Ciudades o países de la Tierra', members: ['Sokovia', 'Lagos', 'Budapest', 'Stuttgart', 'Westview'] },
  { title: 'Organizaciones', members: ['HYDRA', 'S.H.I.E.L.D.', 'A.I.M.', 'Los Diez Anillos', 'S.W.O.R.D.'] },
  { title: 'Intérpretes de Vengadores originales', members: ['Robert Downey Jr.', 'Chris Evans', 'Chris Hemsworth', 'Scarlett Johansson', 'Mark Ruffalo', 'Jeremy Renner'] },
  { title: 'Acompañantes de Peter Parker', members: ['MJ', 'Ned Leeds', 'May Parker', 'Happy Hogan'] },
  { title: 'Antagonistas de Spider-Man', members: ['Vulture', 'Mysterio', 'Green Goblin', 'Doctor Octopus', 'Electro'] },
  { title: 'Relacionados con la Sala Roja', members: ['Black Widow', 'Yelena Belova', 'Red Guardian', 'Taskmaster', 'Melina Vostokoff'] },
  { title: 'Cambian de tamaño o trabajan con partículas Pym', members: ['Ant-Man', 'Wasp', 'Yellowjacket', 'Hank Pym', 'Janet van Dyne'] },
  { title: 'Series estrenadas en Disney+', members: ['WandaVision', 'Loki', 'Hawkeye', 'Moon Knight', 'Ms. Marvel', 'Echo'] },
]

export function buildConnections(seed: string) {
  const random = randomFrom('connections:' + seed)
  // Con obras marcadas solo quedan los grupos de personajes ya presentados.
  const debut = new Map<string, string>(characters.map(item => [item.name, item.debut]))
  const available = !getScope() ? connectionGroups : connectionGroups
    .map(group => ({ title: group.title, members: group.members.filter(member => debut.has(member) && inScope(debut.get(member)!)) }))
    .filter(group => group.members.length >= 4)
  for (let attempt = 0; available.length >= 4 && attempt < 200; attempt++) {
    const picked = shuffle(available, random).slice(0, 4)
    // Solo valen las fichas que pertenecen a un único grupo de los cuatro elegidos.
    const groups = picked.map(group => ({ title: group.title,
      entries: shuffle(group.members.filter(member => picked.filter(other => other.members.includes(member)).length === 1), random).slice(0, 4) }))
    if (groups.every(group => group.entries.length === 4)) return groups
  }
  throw new NotEnough('No hay grupos suficientes para un tablero único.')
}
