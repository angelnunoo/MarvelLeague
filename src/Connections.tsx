import { useState } from 'react'
import { films } from './films'
import { randomFrom, shuffle } from './engine'

export const groups = [
  { title: 'Fase 1 · títulos sin subtítulo y sin Avengers', matches: ([title, , phase]: typeof films[number]) => phase === 1 && !title.includes(':') && !title.includes('Avengers') },
  { title: 'Avengers en el título', matches: ([title]: typeof films[number]) => title.includes('Avengers') },
  { title: 'Estrenos de 2013 y 2014', matches: ([, date]: typeof films[number]) => date >= '2013' && date < '2015' },
  { title: 'Estrenos de 2018 y 2019 sin Avengers', matches: ([title, date]: typeof films[number]) => date >= '2018' && date < '2020' && !title.includes('Avengers') },
].map(group => ({ title: group.title, entries: films.filter(group.matches).map(([title]) => title) }))

export function Connections({ reset }: { reset: () => void }) {
  const [tiles] = useState(() => shuffle(groups.flatMap(group => group.entries), randomFrom(crypto.randomUUID())))
  const [selected, setSelected] = useState<string[]>([])
  const [solved, setSolved] = useState<number[]>([])
  const [errors, setErrors] = useState(0)
  const [message, setMessage] = useState('')
  const over = errors === 4 || solved.length === 4
  const remaining = tiles.filter(tile => !solved.some(index => groups[index].entries.includes(tile)))

  function submit() {
    const index = groups.findIndex(group => selected.every(tile => group.entries.some(entry => entry === tile)))
    setSelected([])
    if (index >= 0) {
      setSolved([...solved, index])
      setMessage(solved.length === 3 ? '¡Has encontrado los cuatro grupos!' : groups[index].title)
    } else {
      setErrors(errors + 1)
      const close = groups.some(group=>selected.filter(tile=>group.entries.some(entry=>entry===tile)).length===3)
      setMessage(errors === 3 ? 'Has agotado los cuatro intentos fallidos.' : close ? 'Tres pertenecen al mismo grupo. Cambia una película.' : 'Revisa la fase, el título o los años de estreno.')
    }
  }

  return <>
    <h2>Cuatro grupos de cuatro</h2>
    <p>Agrupa las películas según su título, fase o fecha de estreno. Errores disponibles: {4 - errors}.</p>
    <ul className="solved-groups">{(errors === 4 ? groups : solved.map(index => groups[index])).map(group => <li key={group.title}><strong>{group.title}</strong><p>{group.entries.join(' · ')}</p></li>)}</ul>
    {!over && <>
      <div className="memory-grid">{remaining.map(tile => <button key={tile} aria-pressed={selected.includes(tile)} onClick={() => {
        if (selected.includes(tile)) setSelected(selected.filter(item => item !== tile))
        else if (selected.length < 4) setSelected([...selected, tile])
      }}>{tile}</button>)}</div>
      <div className="account-actions"><button onClick={() => setSelected([])} disabled={selected.length === 0}>Limpiar selección</button><button className="primary" onClick={submit} disabled={selected.length !== 4}>Comprobar grupo</button></div>
    </>}
    <p role="status">{message}</p>
    {over && <button onClick={reset}>Volver a jugar</button>}
  </>
}
