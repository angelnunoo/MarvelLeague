import { useState } from 'react'
import { Check } from 'lucide-react'
import { Art } from './art'
import { works } from './content/catalogue'
import { films } from './films'
import { savedWatched, saveWatched } from './SpoilerSettings'

const television = (source: string) => source.includes('(Marvel_Television)')
const groups = [
  ...[1, 2, 3].map(phase => ({ name: 'Fase ' + phase, titles: films.filter(film => film[2] === phase).map(film => String(film[0])) })),
  ...[4, 5, 6].map(phase => ({ name: 'Fase ' + phase, titles: works.filter(item => item.kind === 'film' && item.phase === phase).map(item => item.title) })),
  { name: 'Series de Marvel Studios', titles: works.filter(item => item.kind === 'series' && !television(item.source)).map(item => item.title) },
  { name: 'Series de Marvel Television', titles: works.filter(item => item.kind === 'series' && television(item.source)).map(item => item.title) },
]
const total = new Set(groups.flatMap(group => group.titles)).size

export function MyFilms() {
  const [watched, setWatched] = useState(savedWatched)
  const update = (next: string[]) => { saveWatched(next); setWatched(next) }
  const mark = (titles: string[], seen: boolean) =>
    update(seen ? [...new Set([...watched, ...titles])] : watched.filter(title => !titles.includes(title)))
  return <>
    <section className="panel seen-summary">
      <p><strong>{watched.length}</strong> de {total} vistas</p>
      <progress aria-label="Obras vistas" value={watched.length} max={total} />
      <p>{watched.length ? 'Los minijuegos de práctica usan solo lo que has marcado.' : 'Marca lo que has visto. Sin marcar nada, los minijuegos usan todo.'} El reto diario puntuado es igual para todos.</p>
      <div className="account-actions">
        <a className="primary" href="#juegos">Jugar</a>
        <button onClick={() => mark(groups.flatMap(group => group.titles), true)}>Marcar todas</button>
        <button onClick={() => update([])} disabled={!watched.length}>Quitar todas</button>
      </div>
    </section>
    {groups.map(group => {
      const all = group.titles.every(title => watched.includes(title))
      return <section key={group.name} className="seen-group" aria-label={group.name}>
        <div className="section-title"><h2>{group.name}</h2>
          <button aria-pressed={all} onClick={() => mark(group.titles, !all)}>{all ? 'Quitar fase o grupo' : 'He visto todo'}</button></div>
        <ul className="seen-grid">{group.titles.map(title => {
          const seen = watched.includes(title)
          return <li key={title}><button aria-pressed={seen} aria-label={title} onClick={() => mark([title], !seen)}>
            <Art title={title} decorative />
            <span>{title}</span>
            {seen && <i aria-hidden="true"><Check size={16} /></i>}
          </button></li>
        })}</ul>
      </section>
    })}
  </>
}
