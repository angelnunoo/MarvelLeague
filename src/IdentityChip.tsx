import { UserRound } from 'lucide-react'
import { Art } from './art'
import { roster } from './content/roster'

/** Nombre y personaje favorito, como se ve arriba a la derecha. */
export function IdentityChip({ name, favorite }: { name: string; favorite?: string | null }) {
  const hero = roster.find(item => item.id === favorite)
  return <>
    {hero ? <Art id={hero.id} title={hero.name} shape="portrait" decorative /> : <UserRound size={16} />}
    <span className="identity-text"><strong>{name}</strong>{hero && <small>{hero.name}</small>}</span>
  </>
}
