import { useState } from 'react'
import { Art, photoCredits, photoOf } from './art'
import { characters, normalizeAnswer, works } from './content/catalogue'
import { films } from './films'
import { SpoilerSettings, savedWatched } from './SpoilerSettings'

const catalogue = [...films.map(([title, released, phase]) => ({ title, released: String(released), phase: Number(phase), kind: 'film', source: '' })),
  ...works.filter(item => !films.some(([title]) => title === item.title))]
type Work = (typeof catalogue)[number]

// Grupos de personajes: quien no sea Vengador ni Guardián va a «Villanos y secundarios».
const avengers = new Set(['iron-man', 'hulk', 'black-widow', 'captain-america', 'thor', 'hawkeye', 'war-machine', 'falcon', 'winter-soldier',
  'vision', 'doctor-strange', 'black-panther', 'spider-man', 'captain-marvel', 'ant-man', 'wasp'])
const guardians = new Set(['star-lord', 'gamora', 'drax', 'rocket', 'groot', 'nebula', 'mantis', 'yondu', 'adam-warlock'])
const characterGroups = [
  { title: 'Vengadores', has: (id: string) => avengers.has(id) },
  { title: 'Guardianes', has: (id: string) => guardians.has(id) },
  { title: 'Villanos y secundarios', has: (id: string) => !avengers.has(id) && !guardians.has(id) },
]
const television = (item: Work) => item.source.includes('(Marvel_Television)')
const workGroups = [
  { title: 'Películas', has: (item: Work) => item.kind === 'film' },
  { title: 'Series de Marvel Studios', has: (item: Work) => item.kind === 'series' && !television(item) },
  { title: 'Series de Marvel Television', has: (item: Work) => item.kind === 'series' && television(item) },
]
const phases = [...new Set(characters.map(item => item.phase))].sort((a, b) => a - b)

export function Universe() {
  const [tab, setTab] = useState<'characters' | 'works'>('characters')
  const [query, setQuery] = useState('')
  const [filtered, setFiltered] = useState(false)
  const [watched, setWatched] = useState(savedWatched)
  const [phase, setPhase] = useState(0)
  const [open, setOpen] = useState<string>()
  const needle = normalizeAnswer(query)
  // Con el filtro activo solo aparece lo que sale íntegramente de obras marcadas como vistas.
  const seen = (titles: string[]) => !filtered || titles.every(title => watched.includes(title))
  const shownWorks = catalogue.filter(item => seen([item.title]) && (!phase || item.phase === phase) && normalizeAnswer(item.title).includes(needle))
  const shownCharacters = characters.filter(item => seen(item.works) && (!phase || item.phase === phase)
    && [item.name, item.alias, item.actor].some(value => normalizeAnswer(value).includes(needle)))
  const sheet = shownCharacters.find(item => item.id === open)

  return <>
    <section className="panel game-panel">
      <label>Buscar personaje, intérprete, película o serie<input type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <SpoilerSettings enabled={filtered} toggle={setFiltered} watched={watched} update={setWatched} />
    </section>
    <div className="universe-tabs" role="group" aria-label="Sección">
      <button aria-pressed={tab === 'characters'} onClick={() => setTab('characters')}>Personajes</button>
      <button aria-pressed={tab === 'works'} onClick={() => { setTab('works'); setOpen(undefined) }}>Películas y series</button>
    </div>
    <div className="rail" role="group" aria-label="Sagas">
      {[0, ...phases].map(value => <button key={value} className="saga" aria-pressed={phase === value} onClick={() => setPhase(value)}>
        <Art title={value ? 'Fase ' + value : 'Todo el universo'} shape="cover" decorative />
        <span className="sr-only">{value ? 'Fase ' + value : 'Todo el universo'}</span>
      </button>)}
    </div>
    {tab === 'characters' && sheet && <section className="panel sheet" aria-label={'Ficha de ' + sheet.name}>
      <Art id={sheet.id} title={sheet.name} shape="portrait" decorative />
      <div><h2>{sheet.name}</h2><p>{sheet.alias} · Interpretado por {sheet.actor}</p>
        <p>{sheet.species} · {sheet.role} · Debut en {sheet.debut} ({sheet.year})</p>
        <p>Aparece en: {sheet.works.join(' · ')}</p>
        {photoOf(sheet.id) && <small>Foto de cosplay o figura: {photoOf(sheet.id)!.author} · <a href={photoOf(sheet.id)!.source} target="_blank" rel="noreferrer">{photoOf(sheet.id)!.license}</a></small>}
        <button onClick={() => setOpen(undefined)}>Cerrar ficha</button></div>
    </section>}
    {tab === 'characters' ? <>
      <h2>Personajes · {shownCharacters.length}</h2>
      {characterGroups.map(group => {
        const list = shownCharacters.filter(item => group.has(item.id))
        return list.length > 0 && <section key={group.title} aria-label={group.title}>
          <h3 className="group-title">{group.title} <small>{list.length}</small></h3>
          <ul className="portraits">{list.map(item => <li key={item.id}>
            <button onClick={() => { setOpen(item.id); window.scrollTo(0, 0) }}><Art id={item.id} title={item.name} shape="portrait" decorative /><span>{item.name}</span></button>
          </li>)}</ul>
        </section>
      })}
    </> : <>
      <h2>Películas y series · {shownWorks.length}</h2>
      {workGroups.map(group => {
        const list = shownWorks.filter(group.has)
        return list.length > 0 && <section key={group.title} aria-label={group.title}>
          <h3 className="group-title">{group.title} <small>{list.length}</small></h3>
          <ul className="posters">{list.map(item => <li key={item.title}><Art title={item.title} />
            <small>{item.phase ? `Fase ${item.phase} · ` : ''}{item.released.slice(0, 4)}</small></li>)}</ul>
        </section>
      })}
    </>}
    <details className="panel credits"><summary>Créditos de las imágenes</summary>
      <p>Fotos de cosplay, figuras y trajes de cada personaje publicadas en Wikimedia Commons con licencia libre. No son imágenes oficiales. Los carteles y los personajes sin foto usan arte original.</p>
      <ul>{photoCredits().map(item => <li key={item.id}>{item.name}: {item.author} · <a href={item.source} target="_blank" rel="noreferrer">{item.license}</a></li>)}</ul>
    </details>
    {!(tab === 'characters' ? shownCharacters : shownWorks).length && <p role="status">Nada coincide con la búsqueda y el filtro actual.</p>}
  </>
}
