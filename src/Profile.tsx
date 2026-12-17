import { Challenge } from './Challenges'
import { useEffect, useState, type FormEvent } from 'react'
import { Activity, Flame, Moon, Shield, Sparkles, Target, Trophy, Zap } from 'lucide-react'
import { characters, works } from './content/catalogue'
import { films } from './films'
import { catalog } from './catalog'
import { Rewards } from './Rewards'
import { supabase } from './supabase'

const avatars = { star: Sparkles, shield: Shield, moon: Moon, bolt: Zap }
const avatarLabels = { star: 'Estrella', shield: 'Escudo', moon: 'Luna', bolt: 'Rayo' }
const covers = { ember: 'Carmesí', cosmic: 'Cósmica', midnight: 'Medianoche' }

type ProfileData = {
  handle: string; own: boolean; avatar: keyof typeof avatars; cover: keyof typeof covers; bio: string
  favoriteCharacter: string | null; favoriteFilm: string | null; favoriteSeries: string | null; shareWithFriends: boolean
  games: number; hits: number; xp: number; level?: number; rank?: string; weeklyGames: number; monthlyGames: number; monthlyPoints: number
  streak: number; bestStreak: number; recent: { day: string; points: number; hits: number; game: string }[]
  byGame: { game: string; games: number; hits: number; total: number; best: number }[]
}

export function Profile({ handle }: { handle?: string }) {
  const [profile, setProfile] = useState<ProfileData>()
  const [editing, setEditing] = useState(false)
  const [previewCover, setPreviewCover] = useState<ProfileData['cover']>()
  const [previewAvatar, setPreviewAvatar] = useState<ProfileData['avatar']>()
  const [message, setMessage] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [pending, setPending] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    if (!supabase) return
    void supabase.rpc('ml_profile', { target_handle: handle ?? null }).then(({ data, error }) => {
      if (!active) return
      if (error) setMessage(error.message)
      else setProfile(data)
    })
    return () => { active = false }
  }, [handle, version])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || pending) return
    const values = new FormData(event.currentTarget)
    const handleValue = String(values.get('handle') ?? '')
    if (!/^[A-Za-z0-9_]{3,24}$/.test(handleValue)) {
      setFieldError('Nombre de usuario: utiliza de 3 a 24 letras, números o guiones bajos.')
      return
    }
    setFieldError('')
    setPending(true)
    const { error } = await supabase.rpc('ml_save_profile', {
      new_handle: handleValue,
      avatar: values.get('avatar'), cover: values.get('cover'), bio: values.get('bio'),
      favorite_character: values.get('character') || null, favorite_film: values.get('film') || null,
      favorite_series: values.get('series') || null, share_with_friends: values.has('share'),
    })
    setPending(false)
    if (error) {
      const fieldIssue = error.message.match(/^(Nombre de usuario|Biografía):[^\n]*/)?.[0]
      setFieldError(fieldIssue ?? '')
      setMessage(fieldIssue ? '' : error.message)
      return
    }
    setFieldError('')
    setMessage('Perfil guardado.')
    setEditing(false)
    setVersion(version + 1)
  }

  if (!profile) return <section className="panel game-panel"><p role="status">{message || 'Cargando perfil…'}</p></section>
  const Avatar = avatars[editing && previewAvatar ? previewAvatar : profile.avatar]
  const levelIndex = profile.level === undefined ? Math.floor(Math.sqrt(profile.xp / 150)) : profile.level - 1
  const floor = 150 * levelIndex ** 2
  const next = 150 * (levelIndex + 1) ** 2
  const total = profile.byGame?.reduce((sum, item) => sum + item.total, 0) ?? 0
  const accuracy = total ? Math.round(profile.hits / total * 100) : null
  const favorites = [characters.find(item => item.id === profile.favoriteCharacter)?.name, profile.favoriteFilm, profile.favoriteSeries].filter(Boolean)

  return <section className="profile-layout" aria-label="Perfil de jugador">
    <article className={`panel profile-cover ${editing && previewCover ? previewCover : profile.cover}`}>
      <div className="profile-person"><span className="profile-avatar"><Avatar size={35} aria-hidden="true" /></span>
        <div><p className="eyebrow">NIVEL {levelIndex + 1}{profile.rank && ' · ' + profile.rank}</p><h2>{profile.handle}</h2></div>
        {!profile.own && <Challenge handle={profile.handle} />}
        {profile.own && <button onClick={() => { setEditing(!editing); setPreviewCover(undefined); setPreviewAvatar(undefined); setMessage('') }}>{editing ? 'Cancelar edición' : 'Editar perfil'}</button>}</div>
      {profile.bio && <p className="profile-bio">{profile.bio}</p>}
      {favorites.length > 0 && <ul className="profile-tags">{favorites.map(item => <li key={item}>{item}</li>)}</ul>}
      <label className="profile-progress">Experiencia <strong>{profile.xp} XP</strong><progress value={profile.xp - floor} max={next - floor} /><small>{next - profile.xp} XP para el siguiente nivel</small></label>
    </article>
    {editing && <form className="panel profile-form" onSubmit={save}>
      <h3>Personalizar perfil</h3>
      <label>Nombre de usuario<input name="handle" defaultValue={profile.handle} minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" autoComplete="username" required aria-describedby={fieldError.startsWith('Nombre de usuario:') ? 'profile-field-error' : undefined} /></label>
      <label>Avatar<select name="avatar" defaultValue={profile.avatar} onChange={event => setPreviewAvatar(event.target.value as ProfileData['avatar'])}>{Object.entries(avatarLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Portada<select name="cover" defaultValue={profile.cover} onChange={event => setPreviewCover(event.target.value as ProfileData['cover'])}>{Object.entries(covers).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="profile-span">Biografía<textarea name="bio" defaultValue={profile.bio} maxLength={280} rows={3} /></label>
      <label>Personaje favorito<select name="character" defaultValue={profile.favoriteCharacter ?? ''}><option value="">Sin elegir</option>{characters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Película favorita<select name="film" defaultValue={profile.favoriteFilm ?? ''}><option value="">Sin elegir</option>{[...films.map(item => item[0]), ...works.filter(item => item.kind === 'film').map(item => item.title)].map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Serie favorita<select name="series" defaultValue={profile.favoriteSeries ?? ''}><option value="">Sin elegir</option>{works.filter(item => item.kind === 'series').map(item => <option key={item.title}>{item.title}</option>)}</select></label>
      <label className="game-toggle profile-span"><input type="checkbox" name="share" defaultChecked={profile.shareWithFriends} /> Permitir que mis amistades vean mi perfil</label>
      {fieldError && <p id="profile-field-error" className="profile-span" role="alert">{fieldError}</p>}
      <button className="primary" disabled={pending}>Guardar perfil</button>
    </form>}
    <div className="profile-metrics">
      <article className="panel"><Trophy size={20} /><strong>{profile.monthlyPoints}</strong><span>Puntos del mes</span></article>
      <article className="panel"><Flame size={20} /><strong>{profile.streak} días</strong><span>Racha · mejor {profile.bestStreak}</span></article>
      <article className="panel"><Target size={20} /><strong>{accuracy === null ? '—' : `${accuracy}%`}</strong><span>Aciertos en diarios</span></article>
      <article className="panel"><Activity size={20} /><strong>{profile.games}</strong><span>Partidas · {profile.weeklyGames} esta semana</span></article>
    </div>
    <section className="panel profile-history"><h3>Actividad reciente</h3>
      {profile.recent.length ? <ul>{profile.recent.map(item => <li key={item.game + item.day}><span>{catalog.find(([id]) => id === item.game)?.[1] ?? 'Quiz'} <time dateTime={item.day}>{new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(item.day))}</time></span><strong>{item.points} pts</strong></li>)}</ul> : <p>Aún no hay partidas competitivas completadas.</p>}
    </section>
    {profile.byGame?.length > 0 && <section className="panel profile-history"><h3>Estadísticas por juego</h3><ul>{profile.byGame.map(item => <li key={item.game}><span>{catalog.find(([id]) => id === item.game)?.[1]}<small> · {item.games} partidas · {item.hits}/{item.total} aciertos</small></span><strong>Mejor: {item.best} pts</strong></li>)}</ul></section>}
{profile.own && <Rewards />}
    <p role="status">{message}</p>
  </section>
}
