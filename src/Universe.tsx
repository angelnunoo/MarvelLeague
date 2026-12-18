import { useState } from 'react'
import { Art } from './art'
import { normalizeAnswer } from './content/catalogue'
import { roster, slug, titles, type Profiled } from './content/roster'
import { works } from './content/catalogue'
import { allFilms } from './content/scope'
import { SpoilerSettings, savedWatched } from './SpoilerSettings'

const phaseOf = new Map<string, number>([...allFilms.map(([title, , phase]) => [title, phase] as const),
  ...works.flatMap(item => item.phase ? [[item.title, item.phase] as const] : [])])
const phases = [...new Set(phaseOf.values())].sort((a, b) => a - b)
type Title = (typeof titles)[number]
const titlesByName = new Map(titles.map(item => [item.title, item]))

function Faces({ list }: { list: Profiled[] }) {
  return <ul className="portraits">{list.map(item => <li key={item.id}>
    <a href={'#universo/' + item.id}><Art id={item.id} title={item.name} shape="portrait" decorative /><span>{item.name}</span></a>
  </li>)}</ul>
}

function Posters({ list }: { list: Title[] }) {
  return <ul className="posters">{list.map(item => <li key={item.title}>
    <a href={'#universo/titulo/' + slug(item.title)}><Art title={item.title} />
      <small>{phaseOf.has(item.title) ? `Fase ${phaseOf.get(item.title)} · ` : ''}{item.released.slice(0, 4)}</small></a>
  </li>)}</ul>
}

export function Universe({ path }: { path: string }) {
  const [tab, setTab] = useState<'characters' | 'works'>('characters')
  const [query, setQuery] = useState('')
  const [filtered, setFiltered] = useState(false)
  const [watched, setWatched] = useState(savedWatched)
  const [phase, setPhase] = useState(0)
  const needle = normalizeAnswer(query)
  // Con el filtro activo solo aparece lo que sale íntegramente de obras marcadas como vistas.
  const seen = (list: string[]) => !filtered || list.every(title => watched.includes(title))

  if (path.startsWith('titulo/')) {
    const title = titles.find(item => slug(item.title) === path.slice(7))
    if (!title) return <p role="status">No encontramos ese título. <a href="#universo">Volver</a></p>
    const list = roster.filter(item => item.works.includes(title.title))
    return <section aria-label={'Personajes de ' + title.title}>
      <a href="#universo" className="back">← Universo</a>
      <div className="panel sheet title-sheet"><Art title={title.title} decorative />
        <div><h2>{title.title}</h2><p>{title.kind === 'film' ? 'Película' : 'Serie'} · {title.released.slice(0, 4)}{phaseOf.has(title.title) ? ` · Fase ${phaseOf.get(title.title)}` : ''}</p>
          <p>{list.length ? `Salen ${list.length} de nuestros personajes.` : 'Todavía no tenemos personajes de este título.'}</p></div>
      </div>
      <Faces list={list} />
    </section>
  }

  if (path) {
    const sheet = roster.find(item => item.id === path)
    if (!sheet) return <p role="status">No encontramos ese personaje. <a href="#universo">Volver</a></p>
    const list = sheet.works.flatMap(title => titlesByName.get(title) ?? [])
    return <article aria-label={'Ficha de ' + sheet.name}>
      <a href="#universo" className="back">← Universo</a>
      <div className="panel sheet character-sheet"><Art id={sheet.id} title={sheet.name} shape="portrait" decorative />
        <div><h2>{sheet.name}</h2><p className="sheet-alias">{sheet.alias}</p>
          <p className="sheet-facts"><span>{sheet.role}</span><span>Interpretado por {sheet.actor}</span><span>{list.length} {list.length === 1 ? 'título' : 'títulos'}</span></p>
          <p className="sheet-bio">{sheet.bio}</p></div>
      </div>
      <h3 className="group-title">Películas <small>{list.filter(item => item.kind === 'film').length}</small></h3>
      <Posters list={list.filter(item => item.kind === 'film')} />
      {list.some(item => item.kind === 'series') && <><h3 className="group-title">Series <small>{list.filter(item => item.kind === 'series').length}</small></h3>
        <Posters list={list.filter(item => item.kind === 'series')} /></>}
    </article>
  }

  const shownWorks = titles.filter(item => seen([item.title]) && (!phase || phaseOf.get(item.title) === phase) && normalizeAnswer(item.title).includes(needle))
  const shownCharacters = roster.filter(item => seen(item.works) && (!phase || item.works.some(title => phaseOf.get(title) === phase))
    && [item.name, item.alias, item.actor].some(value => normalizeAnswer(value).includes(needle)))

  return <>
    <section className="panel game-panel universe-search">
      <label>Buscar personaje, intérprete, película o serie<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label>Ver quién sale en<select value="" onChange={event => { if (event.target.value) location.hash = 'universo/titulo/' + event.target.value }}>
        <option value="">Elige una película o serie…</option>
        {titles.filter(item => seen([item.title])).map(item => <option key={item.title} value={slug(item.title)}>{item.title} ({item.released.slice(0, 4)})</option>)}
      </select></label>
      <SpoilerSettings enabled={filtered} toggle={setFiltered} watched={watched} update={setWatched} />
    </section>
    <div className="universe-tabs" role="group" aria-label="Sección">
      <button aria-pressed={tab === 'characters'} onClick={() => setTab('characters')}>Personajes</button>
      <button aria-pressed={tab === 'works'} onClick={() => setTab('works')}>Películas y series</button>
    </div>
    <div className="rail" role="group" aria-label="Sagas">
      {[0, ...phases].map(value => <button key={value} className="saga" aria-pressed={phase === value} onClick={() => setPhase(value)}>
        <Art title={value ? 'Fase ' + value : 'Todo el universo'} shape="cover" decorative />
        <span className="sr-only">{value ? 'Fase ' + value : 'Todo el universo'}</span>
      </button>)}
    </div>
    {tab === 'characters' ? <>
      <h2>Personajes · {shownCharacters.length}</h2>
      <Faces list={shownCharacters} />
    </> : <>
      <p className="intro">Toca un cartel para ver quién sale.</p>
      <h2>Películas y series · {shownWorks.length}</h2>
      {[['Películas', 'film'], ['Series', 'series']].map(([heading, kind]) => {
        const list = shownWorks.filter(item => item.kind === kind)
        return list.length > 0 && <section key={kind} aria-label={heading}>
          <h3 className="group-title">{heading} <small>{list.length}</small></h3>
          <Posters list={list} />
        </section>
      })}
    </>}
    {!(tab === 'characters' ? shownCharacters : shownWorks).length && <p role="status">Nada coincide con la búsqueda y el filtro actual.</p>}
  </>
}
