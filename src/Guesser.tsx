import { readPractice, savePractice, PersonalBest } from './practiceSave'
import { useEffect, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Check, CircleHelp, Minus, X } from 'lucide-react'
import { characters, characterPool, namesOf, normalizeAnswer, type Character, type Difficulty } from './content/catalogue'
import { randomFrom } from './engine'
import { Art } from './art'

export function compareSet(guess: string[], answer: string[]) {
  if (!guess.length || !answer.length) return 'unknown'
  const overlap = guess.filter(value => answer.includes(value)).length
  if (overlap === guess.length && overlap === answer.length) return 'exact'
  return overlap ? 'partial' : 'miss'
}

const statusText = { exact: 'Coincidencia exacta', partial: 'Coincidencia parcial', miss: 'Sin coincidencia', unknown: 'Dato sin verificar', up: 'El objetivo es mayor', down: 'El objetivo es menor' }
export type CellStatus = keyof typeof statusText
const labels = ['Género', 'Especie', 'Continuidad', 'Afiliaciones registradas', 'Atributos', 'Papel', 'Primera aparición', 'Fase', 'Año']
const ordinal = (guess: number, target: number): CellStatus => Number.isFinite(guess) && Number.isFinite(target) ? target === guess ? 'exact' : target > guess ? 'up' : 'down' : 'unknown'
const scalar = (guess: string, target: string): CellStatus => !guess || !target ? 'unknown' : guess === target ? 'exact' : 'miss'
const title = (values: string[]) => values.join(' · ') || 'Dato desconocido'

export function guesserCells(guess: Character, target: Character): [string, CellStatus][] {
  return [
    [guess.gender || 'Dato desconocido', scalar(guess.gender, target.gender)],
    [guess.species || 'Dato desconocido', scalar(guess.species, target.species)],
    ['UCM principal', 'exact'],
    [title(guess.teams), compareSet(guess.teams, target.teams)],
    [title(guess.skills), compareSet(guess.skills, target.skills)],
    [guess.role, scalar(guess.role, target.role)],
    [guess.debut, scalar(guess.debut, target.debut)],
    [String(guess.phase), ordinal(guess.phase, target.phase)],
    [String(guess.year), ordinal(guess.year, target.year)],
  ]
}

export const guesserScore = (misses: number, hints: number) => Math.max(0, 1000 - 70 * misses - 120 * hints)

export function Guesser({ seed, difficulty, reset, watched }: { seed: string; difficulty: Difficulty; reset: () => void; watched?: ReadonlySet<string> }) {
  const visible = characters.filter(item => !watched || item.works.every(work => watched.has(work)))
  const pool = characterPool(difficulty).filter(item => visible.includes(item))
  const target = pool[Math.floor(randomFrom(seed)() * pool.length)]
  const [saved] = useState(()=>readPractice('guesser'))
  const [query, setQuery] = useState('')
  const [guesses, setGuesses] = useState<Character[]>(()=>[...new Set(saved?.ids)].flatMap(id=>visible.filter(c=>c.id===id)))
  const [hints, setHints] = useState(saved?.hints ?? 0)
  const [message, setMessage] = useState('')
  const [ended, setEnded] = useState(false)
  const won = guesses.some(guess => guess.id === target?.id)
  const filtered = !!watched
  useEffect(() => {
    savePractice('guesser', won || ended ? null : { seed, difficulty, filtered, ids: guesses.map(item => item.id), hints })
  }, [seed, difficulty, filtered, guesses, hints, won, ended])
  const matching = visible.filter(item => !guesses.includes(item) && [item.name, item.alias].some(value => normalizeAnswer(value).includes(normalizeAnswer(query))))
  if (!target || (watched && pool.length < 3)) return <section className="panel game-panel"><h2>Faltan obras vistas</h2><p>Marca más películas o series para obtener al menos tres personajes compatibles en esta dificultad.</p></section>
  const availableHints = [`Debutó en la fase ${target.phase}.`, `Primera aparición: ${target.debut}.`]
  const maxHints = difficulty === 'Experto' ? 1 : availableHints.length

  function submit(event: FormEvent) {
    event.preventDefault()
    const normalized = normalizeAnswer(query)
    const exact = matching.find(item => normalizeAnswer(item.name) === normalized)
    const aliases = matching.filter(item => normalizeAnswer(item.alias) === normalized)
    const candidate = exact ?? (aliases.length === 1 ? aliases[0] : matching.length === 1 ? matching[0] : undefined)
    if (!candidate) {
      setMessage('Selecciona un personaje nuevo del catálogo.')
      return
    }
    if (won) return
    setGuesses([...guesses, candidate])
    setQuery('')
    setMessage(candidate.id === target?.id ? `¡Acertaste! El personaje era ${target.name}.` : `Intento ${guesses.length + 1} registrado.`)
  }

  return <section className="panel game-panel game-wide">
    <div className="game-top"><div><p className="eyebrow">PERSONAJE SECRETO</p><h2>¿Quién es?</h2></div><strong className="game-score">{ended ? 0 : guesserScore(guesses.length - Number(won), hints)} pts de práctica</strong></div>
    {!won && !ended && <form className="game-form" onSubmit={submit}>
      <label>Personaje o alias<input value={query} onChange={event => setQuery(event.target.value)} list="guesser-characters" autoComplete="off" required /></label>
      <datalist id="guesser-characters">{matching.map(item => <option key={item.id} value={item.name}>{namesOf(item).slice(1).join(" · ")}</option>)}</datalist>
      <button className="primary">Comparar</button>
    </form>}
    {!won && !ended && <div className="friends-actions">
      {hints < maxHints && <button className="hint-button" onClick={() => setHints(hints + 1)}><CircleHelp size={17} /> Usar pista · 120 pts</button>}
      <button className="hint-button" onClick={() => { setEnded(true); setMessage('El personaje era ' + target.name + '.') }}>Terminar partida</button>
    </div>}
    {hints > 0 && <ul className="game-hints">{availableHints.slice(0, hints).map(hint => <li key={hint}>{hint}</li>)}</ul>}
    <p role="status">{message}</p>
    {(won || ended) && <figure className="reveal"><Art id={target.id} title={target.name} shape="portrait" decorative /><figcaption>{target.name}</figcaption></figure>}
    {won && <p><PersonalBest game="guesser" difficulty={difficulty} score={guesserScore(guesses.length - 1, hints)} /></p>}
    {(won || ended) && <button onClick={reset}>Jugar de nuevo</button>}
    <Comparison rows={[...guesses].reverse().map(guess => ({ id: guess.id, name: guess.name, cells: guesserCells(guess, target) }))} />
  </section>
}

export type ComparisonRow = { id: string; name: string; cells: [string, CellStatus][] }

export function Comparison({ rows }: { rows: ComparisonRow[] }) {
  if (!rows.length) return null
  return <div className="comparison-scroll" tabIndex={0} role="region" aria-label="Historial de comparaciones">
    <ul className="comparison-legend">
      <li><span className="swatch exact" /> Exacta</li>
      <li><span className="swatch partial" /> Parcial</li>
      <li><span className="swatch miss" /> Incorrecta</li>
      <li><span className="swatch unknown" /> Dato sin verificar</li>
      <li><span className="swatch up" /> Valor mayor</li>
      <li><span className="swatch down" /> Valor menor</li>
    </ul>
    <table className="comparison"><thead><tr><th scope="col">Personaje</th>{labels.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.map(guess => <tr key={guess.id}><th scope="row"><Art id={guess.id} title={guess.name} shape="portrait" decorative />{guess.name}</th>{guess.cells.map(([value, status], index) => {
      const Icon = { exact: Check, partial: Minus, miss: X, unknown: CircleHelp, up: ArrowUp, down: ArrowDown }[status]
      return <td key={labels[index]}><span className={`comparison-cell ${status}`}><Icon size={16} aria-hidden="true" /><span className="sr-only">{statusText[status]}. </span>{value}</span></td>
    })}</tr>)}</tbody></table>
  </div>
}
