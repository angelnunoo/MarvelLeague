import { Verdict } from './Verdict'
import { useState } from 'react'
import { randomFrom, shuffle } from './engine'
import { buildConnections } from './content/connections'

export function Connections({ seed, reset }: { seed: string; reset: () => void }) {
  const [{ groups, tiles }] = useState(() => {
    const groups = buildConnections(seed)
    return { groups, tiles: shuffle(groups.flatMap(group => group.entries), randomFrom(seed)) }
  })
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
      setMessage(errors === 3 ? 'Has agotado los cuatro intentos fallidos.' : close ? 'Tres pertenecen al mismo grupo. Cambia una ficha.' : 'Esas cuatro no forman un grupo.')
    }
  }

  return <>
    <h2>Cuatro grupos de cuatro</h2>
    <p>Agrupa personajes, objetos, lugares e intérpretes por lo que tienen en común. Errores disponibles: {4 - errors}.</p>
    <ul className="solved-groups">{(errors === 4 ? groups : solved.map(index => groups[index])).map(group => <li key={group.title}><strong>{group.title}</strong><p>{group.entries.join(' · ')}</p></li>)}</ul>
    {!over && <>
      <div className="memory-grid">{remaining.map(tile => <button key={tile} aria-pressed={selected.includes(tile)} onClick={() => {
        if (selected.includes(tile)) setSelected(selected.filter(item => item !== tile))
        else if (selected.length < 4) setSelected([...selected, tile])
      }}>{tile}</button>)}</div>
      <div className="account-actions"><button onClick={() => setSelected([])} disabled={selected.length === 0}>Limpiar selección</button><button className="primary" onClick={submit} disabled={selected.length !== 4}>Comprobar grupo</button></div>
    </>}
    <Verdict text={message} />
    {over && <button onClick={reset}>Volver a jugar</button>}
  </>
}
