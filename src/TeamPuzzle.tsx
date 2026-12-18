import { Verdict } from './Verdict'
import { Art } from './art'
import { CharacterPicker } from './CharacterPicker'
import { useState, type FormEvent } from 'react'
import { characters, identify, type Difficulty } from './content/catalogue'
import { buildDraft, buildGrid, solveAssignments } from './content/grid'

export function TeamPuzzle({ game, seed, difficulty, reset }: { game: 'grid' | 'draft'; seed: string; difficulty: Difficulty; reset: () => void }) {
  const [board] = useState(() => game === 'grid' ? buildGrid(seed, difficulty) : null)
  const [draft] = useState(() => game === 'draft' ? buildDraft(seed, difficulty) : [])
  const slots = board?.slots ?? draft.map(item => item.accepts)
  const [filled, setFilled] = useState<Record<number, string>>({})
  const [selected, setSelected] = useState(0)
  const [entry, setEntry] = useState('')
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const limit = game === 'grid' ? 12 : 8
  const won = Object.keys(filled).length === slots.length
  const done = won || attempts >= limit
  const labels = board ? board.rows.flatMap(row => board.columns.map(column => `${row.label} · ${column.label}`)) : draft.map(item => item.label)

  function submit(event: FormEvent) {
    event.preventDefault()
    choose(identify(characters, entry))
  }

  function choose(candidate: { id: string; name: string } | undefined) {
    if (!candidate || Object.values(filled).includes(candidate.id)) {
      setFeedback('Selecciona un personaje del catálogo que todavía no hayas usado.')
      return
    }
    setAttempts(attempts + 1)
    if (!slots[selected].includes(candidate.id)) {
      setFeedback('El personaje no cumple la condición de esta casilla.')
      return
    }
    const next = { ...filled, [selected]: candidate.id }
    const missing = slots.filter((_, position) => !next[position])
    if (!solveAssignments(missing, new Set(Object.values(next)))) {
      setFeedback('Ese personaje encaja aquí, pero dejaría el resto del tablero sin solución.')
      return
    }
    setFilled(next)
    setEntry('')
    setFeedback(`${candidate.name} añadido al equipo.`)
    const open = slots.findIndex((_, position) => !next[position])
    if (open !== -1) setSelected(open)
  }

  return <section className="panel game-panel game-wide">
    <div className="game-top"><div><p className="eyebrow">{attempts} / {limit} INTENTOS</p><h2>{game === 'grid' ? 'Cruza los atributos' : 'Construye tu equipo'}</h2></div><strong className="game-score">{Object.keys(filled).length} / {slots.length} casillas</strong></div>
    <div className={board ? 'team-tiles team-grid' : 'team-tiles'}>{slots.map((_, index) =>
      <button key={labels[index]} disabled={done || Boolean(filled[index])} aria-pressed={selected === index} onClick={() => setSelected(index)}>
        <span>{labels[index]}</span>{filled[index] && <strong><Art id={filled[index]} title={filled[index]} shape="portrait" decorative />{characters.find(item => item.id === filled[index])?.name}</strong>}
      </button>)}</div>
    {!done ? <form className="game-form" onSubmit={submit}>
      <CharacterPicker label="Personaje para la casilla" value={entry} onChange={setEntry} items={characters.filter(item => !Object.values(filled).includes(item.id))} onPick={choose} />
      <button className="primary">Añadir</button>
    </form> : <><h3>{won ? '¡Equipo completo!' : 'Intentos agotados'}</h3><button onClick={reset}>Jugar de nuevo</button></>}
    <Verdict text={feedback} />
  </section>
}
