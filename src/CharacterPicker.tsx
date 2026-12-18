import { memo } from 'react'
import { Art } from './art'
import { normalizeAnswer } from './content/catalogue'

// Las fotos no se redibujan al escribir: las que no coinciden solo se ocultan.
const Portrait = memo(Art)

type Item = { id: string; name: string; alias?: string }

export function CharacterPicker({ label, value, onChange, items, onPick, disabled }: {
  label: string; value: string; onChange: (value: string) => void; items: readonly Item[]
  onPick: (item: Item) => void; disabled?: boolean
}) {
  const query = normalizeAnswer(value)
  const matches = (item: Item) => normalizeAnswer(item.name + ' ' + (item.alias ?? '')).includes(query)
  return <div className="hero-picker">
    <label>{label}<input value={value} onChange={event => onChange(event.target.value)} placeholder="Busca o toca una foto" autoComplete="off" required /></label>
    <div className="hero-picker-grid" role="group" aria-label="Personajes">{items.map(item =>
      <button key={item.id} hidden={!matches(item)} type="button" disabled={disabled} aria-label={'Elegir ' + item.name} onClick={() => onPick(item)}>
        <Portrait id={item.id} title={item.name} shape="portrait" decorative /><span>{item.name}</span>
      </button>)}
      {!items.some(matches) && <p>Ningún personaje coincide.</p>}
    </div>
  </div>
}
