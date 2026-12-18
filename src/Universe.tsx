import { useState } from 'react'
import { Art, photoCredits, photoOf } from './art'
import { characters, normalizeAnswer, works } from './content/catalogue'
import { films } from './films'
import { SpoilerSettings, savedWatched } from './SpoilerSettings'

const catalogue = [...films.map(([title, , phase]) => ({ title, phase: Number(phase), kind: 'film' })),
  ...works.filter(item => !films.some(([title]) => title === item.title))]
const phases = [...new Set(characters.map(item => item.phase))].sort((a, b) => a - b)

export function Universe() {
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
    <div className="rail" role="group" aria-label="Sagas">
      {[0, ...phases].map(value => <button key={value} className="saga" aria-pressed={phase === value} onClick={() => setPhase(value)}>
        <Art title={value ? 'Fase ' + value : 'Todo el universo'} shape="cover" decorative />
        <span className="sr-only">{value ? 'Fase ' + value : 'Todo el universo'}</span>
      </button>)}
    </div>
    {sheet && <section className="panel sheet" aria-label={'Ficha de ' + sheet.name}>
      <Art id={sheet.id} title={sheet.name} shape="portrait" decorative />
      <div><h2>{sheet.name}</h2><p>{sheet.alias} · Interpretado por {sheet.actor}</p>
        <p>{sheet.species} · {sheet.role} · Debut en {sheet.debut} ({sheet.year})</p>
        <p>Aparece en: {sheet.works.join(' · ')}</p>
        {photoOf(sheet.id) && <small>Foto de cosplay o figura: {photoOf(sheet.id)!.author} · <a href={photoOf(sheet.id)!.source} target="_blank" rel="noreferrer">{photoOf(sheet.id)!.license}</a></small>}
        <button onClick={() => setOpen(undefined)}>Cerrar ficha</button></div>
    </section>}
    <h2>Personajes · {shownCharacters.length}</h2>
    <ul className="portraits">{shownCharacters.map(item => <li key={item.id}>
      <button onClick={() => { setOpen(item.id); window.scrollTo(0, 0) }}><Art id={item.id} title={item.name} shape="portrait" decorative /><span>{item.name}</span></button>
    </li>)}</ul>
    <h2>Películas y series · {shownWorks.length}</h2>
    <ul className="posters">{shownWorks.map(item => <li key={item.title}><Art title={item.title} />
      <small>{item.kind === 'film' ? 'Película' : 'Serie'} · Fase {item.phase}</small></li>)}</ul>
    <details className="panel credits"><summary>Créditos de las imágenes</summary>
      <p>Fotos de cosplay, figuras y trajes de cada personaje publicadas en Wikimedia Commons con licencia libre. No son imágenes oficiales. Los carteles y los personajes sin foto usan arte original.</p>
      <ul>{photoCredits().map(item => <li key={item.id}>{item.name}: {item.author} · <a href={item.source} target="_blank" rel="noreferrer">{item.license}</a></li>)}</ul>
    </details>
    {!shownWorks.length && !shownCharacters.length && <p role="status">Nada coincide con la búsqueda y el filtro actual.</p>}
  </>
}
