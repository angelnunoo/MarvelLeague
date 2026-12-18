// Títulos usados en España, para redactar las preguntas. Las claves son las del catálogo.
const spanish: Record<string, string> = {
  'The Incredible Hulk': 'El increíble Hulk', 'Captain America: The First Avenger': 'Capitán América: El primer vengador', 'The Avengers': 'Los Vengadores',
  'Thor: The Dark World': 'Thor: El mundo oscuro', 'Captain America: The Winter Soldier': 'Capitán América: El Soldado de Invierno',
  'Guardians of the Galaxy': 'Guardianes de la Galaxia', 'Avengers: Age of Ultron': 'Vengadores: La era de Ultrón', 'Captain America: Civil War': 'Capitán América: Civil War',
  'Guardians of the Galaxy Vol. 2': 'Guardianes de la Galaxia Vol. 2', 'Avengers: Infinity War': 'Vengadores: Infinity War', 'Ant-Man and the Wasp': 'Ant-Man y la Avispa',
  'Captain Marvel': 'Capitana Marvel', 'Avengers: Endgame': 'Vengadores: Endgame', 'Spider-Man: Far From Home': 'Spider-Man: Lejos de casa',
  'Guardians of the Galaxy Vol. 3': 'Guardianes de la Galaxia Vol. 3', 'Black Widow': 'Viuda Negra', 'Shang-Chi and the Legend of the Ten Rings': 'Shang-Chi y la leyenda de los Diez Anillos',
}
export const spanishTitle = (work: string) => spanish[work] ?? work
