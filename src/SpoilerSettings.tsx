import { films } from './films'
import { works } from './content/catalogue'

const titles = [...films.map(([title]) => title), ...works.map(item => item.title)]
const storageKey = 'marvelleague-watched-works'

export function savedWatched(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(list) ? titles.filter(title => list.includes(title)) : []
  } catch { return [] }
}

export function saveWatched(list: string[]) {
  try { localStorage.setItem(storageKey, JSON.stringify(list)) } catch { /* Continue without browser storage. */ }
}

export function SpoilerSettings({ enabled, toggle, watched, update }: {
  enabled: boolean; toggle: (value: boolean) => void; watched: string[]; update: (value: string[]) => void
}) {
  return <section className="game-spoiler">
    <label className="game-toggle"><input type="checkbox" checked={enabled} onChange={event => toggle(event.target.checked)} /> Filtrar por obras vistas</label>
    {enabled && <details><summary>Elegir películas y series · {watched.length} vistas</summary>
      <div className="spoiler-list">{titles.map(title => <label key={title}><input type="checkbox" checked={watched.includes(title)} onChange={event => {
        const next = event.target.checked ? [...watched, title] : watched.filter(item => item !== title)
        saveWatched(next)
        update(next)
      }} />{title}</label>)}</div>
    </details>}
  </section>
}
