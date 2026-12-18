import { useEffect, useRef, useState } from 'react'
import { Art } from './art'
import { normalizeAnswer } from './content/catalogue'
import { roster } from './content/roster'
import { IdentityChip } from './IdentityChip'

/** Galería de personajes: al tocar uno se ve cómo quedará antes de elegirlo. */
export function FavoritePicker({ name, current, busy, onChoose }: {
  name: string; current: string | null; busy: boolean; onChoose: (id: string | null, asAvatar: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [candidate, setCandidate] = useState<string>()
  const [asAvatar, setAsAvatar] = useState(true)
  const needle = normalizeAnswer(query)
  const preview = useRef<HTMLDivElement>(null)
  // Al tocar un personaje se sube hasta la vista previa, una vez dibujada.
  useEffect(() => { if (candidate) preview.current?.scrollIntoView({ block: 'start' }) }, [candidate])
  const hero = roster.find(item => item.id === (candidate ?? current))
  const matches = (item: (typeof roster)[number]) => normalizeAnswer(item.name + ' ' + item.alias).includes(needle)

  return <fieldset className="profile-span favorite-picker">
    <legend>Personaje favorito</legend>
    {hero ? <div ref={preview} className="favorite-preview" role="region" aria-label="Vista previa del personaje">
      <Art id={hero.id} title={hero.name} shape="portrait" decorative />
      <div>
        <p className="eyebrow">{hero.id === current ? 'Tu favorito' : 'Así quedaría'}</p>
        <h4>{hero.name}</h4>
        <p>{hero.bio}</p>
        <p className="identity"><IdentityChip name={name} favorite={hero.id} /></p>
        {hero.id !== current ? <>
          <label className="game-toggle"><input type="checkbox" checked={asAvatar} onChange={event => setAsAvatar(event.target.checked)} />Usarlo también como foto de perfil</label>
          <button type="button" className="primary" disabled={busy} onClick={() => { onChoose(hero.id, asAvatar); setCandidate(undefined) }}>Elegir a {hero.name}</button>
          <button type="button" className="secondary" onClick={() => setCandidate(undefined)}>Cancelar</button>
        </> : <button type="button" className="secondary" disabled={busy} onClick={() => onChoose(null, false)}>Quitar favorito</button>}
      </div>
    </div> : <p>Toca un personaje para ver cómo queda.</p>}
    <input type="search" aria-label="Buscar personaje" placeholder="Buscar personaje" value={query} onChange={event => setQuery(event.target.value)} />
    <div className="favorite-grid">{roster.map(item =>
      <button type="button" key={item.id} hidden={!matches(item)} aria-pressed={hero?.id === item.id} onClick={() => setCandidate(item.id)}><Art id={item.id} title={item.name} shape="portrait" decorative /><span>{item.name}</span></button>)}
    </div>
  </fieldset>
}
