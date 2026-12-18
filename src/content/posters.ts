import { films } from '../films.ts'
import { works } from './catalogue.ts'

// Carteles de public/posters/, recortados a 400×600. Ver SOURCES.md.
const without = new Set(['Guardians of the Galaxy Vol. 3'])
const titles = new Set<string>([...films.map(film => film[0]), ...works.map(item => item.title)])
const slug = (title: string) => title.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const posterOf = (title: string) => titles.has(title) && !without.has(title) ? `/posters/${slug(title)}.webp` : undefined
