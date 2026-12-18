import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Moon, Shield, Sparkles, Zap } from 'lucide-react'
import { characters, works } from './content/catalogue'
import { films } from './films'
import { catalog, playable } from './catalog'
import { Collection, type RewardsState } from './Rewards'
import { cosmetics, type Reward } from './rewardNames'
import { Art, photoOf } from './art'
import { posterOf } from './content/posters'
import { supabase } from './supabase'

const avatars = { star: Sparkles, shield: Shield, moon: Moon, bolt: Zap }
const avatarLabels = { star: 'Estrella', shield: 'Escudo', moon: 'Luna', bolt: 'Rayo' }
const covers = { ember: 'Carmesí', cosmic: 'Cósmica', midnight: 'Medianoche' }
const accents = { amber: '#ffd094', rose: '#ff9cba', violet: '#ccaaff', teal: '#91e3dc' }
const accentLabels = { amber: 'Ámbar', rose: 'Rosa', violet: 'Violeta', teal: 'Turquesa' }
type Style = {
  handle: string; displayName: string; avatar: keyof typeof avatars; cover: keyof typeof covers; accent: keyof typeof accents
  bio: string; favoriteCharacter: string | null; favoriteFilm: string | null; favoriteSeries: string | null
  avatarImage: string | null; coverImage: string | null; favoriteGames: string[]
  showAvatar: boolean; showCover: boolean
  titleReward: Reward | null; frameReward: Reward | null; badges: Reward[]
  shareWithFriends: boolean; activityFriends: boolean; statsFriends: boolean; duelsFriends: boolean
}
type ProfileData = Style & {
  own: boolean; xp: number; level?: number; rank?: string
  canSeeActivity?: boolean; canSeeStats?: boolean
  canCompare?: boolean
  games?: number; hits?: number; weeklyGames?: number; monthlyPoints?: number
  streak?: number; bestStreak?: number; recent?: { day: string; points: number; game: string }[]
  byGame?: { game: string; games: number; hits: number; total: number; best: number }[]
  duels?: { wins: number; losses: number; draws: number } | null
}

const titleForGame = (id: string) => catalog.find(([game]) => game === id)?.[1] ?? id
const visibleDate = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeZone: 'UTC' })
const filmChoices = [...new Set([...films.map(item => item[0]), ...works.filter(item => item.kind === 'film').map(item => item.title)])]
const cosmeticChoices = Object.keys(cosmetics) as Reward[]
const sectionLabels = { summary: 'Resumen', stats: 'Estadísticas', awards: 'Colección' }
type Extra = { banner: Reward | null; rivals: { handle: string; games: number; wins: number; losses: number; draws: number }[] }
type Section = keyof typeof sectionLabels

function profileStyle(profile: ProfileData): Style {
  return {
    handle: profile.handle, displayName: profile.displayName ?? profile.handle, bio: profile.bio ?? '',
    avatar: profile.avatar, cover: profile.cover, accent: profile.accent ?? 'amber',
    avatarImage: profile.avatarImage ?? null, coverImage: profile.coverImage ?? null,
    showAvatar: profile.showAvatar ?? true, showCover: profile.showCover ?? true,
    favoriteCharacter: profile.favoriteCharacter ?? null, favoriteFilm: profile.favoriteFilm ?? null, favoriteSeries: profile.favoriteSeries ?? null,
    favoriteGames: profile.favoriteGames ?? [], titleReward: profile.titleReward ?? null, frameReward: profile.frameReward ?? null, badges: profile.badges ?? [],
    shareWithFriends: profile.shareWithFriends ?? false, activityFriends: profile.activityFriends ?? true,
    statsFriends: profile.statsFriends ?? true, duelsFriends: profile.duelsFriends ?? false,
  }
}

async function prepareImage(file: File, kind: 'avatarImage' | 'coverImage') {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5_000_000) {
    throw Error('Usa un archivo JPEG, PNG o WebP de hasta 5 MB.')
  }
  const image = await createImageBitmap(file).catch(() => { throw Error('La imagen no se pudo abrir.') })
  try {
    if (image.width * image.height > 24_000_000) throw Error('La imagen admite hasta 24 megapíxeles.')
    const limit = kind === 'avatarImage' ? 192 : 960
    const scale = Math.min(1, limit / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw Error('No se pudo preparar la imagen.')
    context.fillStyle = '#211829'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const result = canvas.toDataURL('image/jpeg', 0.74)
    if (result.length > (kind === 'avatarImage' ? 60_000 : 160_000)) throw Error('Elige una imagen con menos detalle o de menor tamaño.')
    return result
  } finally { image.close() }
}

export function Profile({ handle, startEditing = false, onSaved }: { handle?: string; startEditing?: boolean; onSaved?: (handle: string) => void }) {
  const [profile, setProfile] = useState<ProfileData>()
  const [draft, setDraft] = useState<Style>()
  const [section, setSection] = useState<Section>('summary')
  const [rewards, setRewards] = useState<RewardsState>()
  const [extra, setExtra] = useState<Extra>()
  const [message, setMessage] = useState('')
  const [saveError, setSaveError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [pending, setPending] = useState(false)
  const [preparingImage, setPreparingImage] = useState(false)
  const [version, setVersion] = useState(0)
  const openOnLoad = useRef(startEditing)
  const saving = useRef(false)

  useEffect(() => {
    let active = true
    if (!supabase) return
    const client = supabase
    void client.rpc('ml_profile', { target_handle: handle ?? null }).then(async ({ data, error }) => {
      if (!active) return
      if (error || !data) { setLoadError(error?.message ?? 'El servidor no devolvió el perfil.'); return }
      const loaded = data as ProfileData
      setLoadError('')
      setProfile(loaded)
      if (openOnLoad.current && loaded.own) {
        openOnLoad.current = false
        setDraft(profileStyle(loaded))
      }
      if (loaded.own) {
        const { data: granted } = await client.rpc('ml_rewards')
        if (active && Array.isArray(granted?.earned)) setRewards(granted)
      }
      const { data: more } = await client.rpc('ml_profile_extra', { target_handle: handle ?? null })
      if (active && more && Array.isArray(more.rivals)) setExtra(more)
    })
    return () => { active = false }
  }, [handle, version])

  async function chooseBanner(code: string | null) {
    if (!supabase || saving.current) return
    saving.current = true
    setPending(true)
    const { error } = await supabase.rpc('ml_set_banner', { code })
    saving.current = false
    setPending(false)
    if (error) setSaveError(error.message)
    else setExtra(previous => ({ rivals: previous?.rivals ?? [], banner: code as Reward | null }))
  }

  function change<K extends keyof Style>(key: K, value: Style[K]) {
    setDraft(previous => previous && { ...previous, [key]: value })
  }

  async function changeImage(file: File | undefined, kind: 'avatarImage' | 'coverImage') {
    if (!file) return
    setPreparingImage(true)
    setSaveError('')
    try {
      const image = await prepareImage(file, kind)
      setDraft(previous => previous && { ...previous, [kind]: image, [kind === 'avatarImage' ? 'showAvatar' : 'showCover']: true })
    }
    catch (error) { setSaveError(error instanceof Error ? error.message : 'No se pudo preparar la imagen.') }
    finally { setPreparingImage(false) }
  }

  async function persist(style: Style) {
    if (!supabase || saving.current) return
    saving.current = true
    setPending(true)
    setSaveError('')
    setMessage('')
    try {
      const { data, error } = await supabase.rpc('ml_save_profile', { payload: {
        handle: style.handle, display_name: style.displayName, avatar: style.avatar, cover: style.cover, accent: style.accent, bio: style.bio,
        avatar_image: style.avatarImage, cover_image: style.coverImage, show_avatar: style.showAvatar, show_cover: style.showCover,
        favorite_character: style.favoriteCharacter,
        favorite_film: style.favoriteFilm, favorite_series: style.favoriteSeries, favorite_games: style.favoriteGames,
        title_reward: style.titleReward, frame_reward: style.frameReward, badges: style.badges,
        share_with_friends: style.shareWithFriends, activity_friends: style.activityFriends, stats_friends: style.statsFriends, duels_friends: style.duelsFriends,
      } })
      if (error || !data) { setSaveError(error?.message ?? 'El servidor no confirmó el guardado.'); return }
      setProfile(data)
      setDraft(undefined)
      setMessage('Perfil guardado.')
      onSaved?.(data.handle)
    } finally { saving.current = false; setPending(false) }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft && !preparingImage) void persist(draft)
  }

  const profileError = loadError && <section className="panel game-panel">
    <p role="alert">No se pudo cargar el perfil. {loadError}</p>
    <button onClick={() => { setLoadError(''); setVersion(value => value + 1) }}>Reintentar</button>
  </section>
  if (!profile) return profileError || <section className="panel game-panel"><p role="status">Cargando perfil…</p></section>

  const stored = profileStyle(profile)
  const display = draft ?? stored
  const Avatar = avatars[display.avatar] ?? Sparkles
  const level = profile.level ?? Math.floor(Math.sqrt(profile.xp / 150)) + 1
  const floor = 150 * (level - 1) ** 2
  const next = 150 * level ** 2
  const favorites = display.favoriteGames.map(titleForGame)
  const records = [...(profile.byGame ?? [])].sort((a,b) => b.best - a.best).slice(0,3)
  const options = cosmeticChoices.filter(reward => rewards?.earned.includes(reward))
  const nextMilestone = rewards?.milestones?.filter(item => item.progress < item.goal)
    .sort((a, b) => b.progress / b.goal - a.progress / a.goal)[0]
  const favouriteCharacter = characters.find(item => item.id === display.favoriteCharacter)
  const busy = pending || preparingImage

  // Una foto de personaje o un cartel se guardan como cualquier imagen subida, ya reducidos.
  async function pickImage(source: string, kind: 'avatarImage' | 'coverImage') {
    try {
      const response = await fetch(source)
      if (!response.ok) throw Error('La imagen no está disponible.')
      await changeImage(new File([await response.blob()], 'galeria.webp', { type: 'image/webp' }), kind)
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'No se pudo preparar la imagen.') }
  }

  function surprise() {
    const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
    const hero = pick(characters)
    setDraft(previous => previous && { ...previous, favoriteCharacter: hero.id, accent: pick(Object.keys(accents) as Style['accent'][]),
      cover: pick(Object.keys(covers) as Style['cover'][]), showCover: true, favoriteFilm: pick(filmChoices),
      favoriteSeries: pick(works.filter(item => item.kind === 'series')).title })
    void pickImage(photoOf(hero.id)!, 'avatarImage')
  }

  function toggleGame(game: string) {
    if (!draft) return
    const games = draft.favoriteGames
    change('favoriteGames', games.includes(game) ? games.filter(item => item !== game) : [...games,game].slice(0,5))
  }

  function toggleBadge(badge: Reward) {
    const badges = display.badges.includes(badge) ? display.badges.filter(item => item !== badge) : [...display.badges,badge]
    if (badges.length > 3) return
    if (draft) change('badges',badges)
    else void persist({ ...stored, badges })
  }

  return <section className="profile-layout" aria-label="Perfil de jugador" style={{ '--profile-accent': accents[display.accent] } as CSSProperties}>
    {profileError}
    <article className={`panel profile-cover ${display.showCover ? display.cover : 'profile-cover-plain'}`}>
      {display.showCover && !display.coverImage && extra?.banner && <Art title={cosmetics[extra.banner].badge} shape="cover" decorative />}
      {display.showCover && display.coverImage && <img className="profile-cover-image" src={display.coverImage} alt="" />}
      <div className="profile-person">
        {display.showAvatar && <span className="profile-avatar" data-frame={display.frameReward ?? undefined}>
          {display.avatarImage ? <img src={display.avatarImage} alt="" /> : <Avatar size={35} aria-hidden="true" />}
        </span>}
        <div className="profile-identity">
          <h2>{display.displayName.trim() || display.handle}</h2>
          <p>@{display.handle} · Nivel {level}</p>
          {display.titleReward && <p>{cosmetics[display.titleReward]?.title}</p>}
        </div>
        {profile.own ? <button disabled={busy} onClick={() => { setDraft(draft ? undefined : stored); setMessage(''); setSaveError('') }}>
          {draft ? 'Cancelar edición' : 'Editar perfil'}
        </button> : <div className="friends-actions">
          {profile.canCompare !== false && <a className="secondary" href={'#comparar/' + stored.handle}>Comparar</a>}
          <a className="secondary" href={'#retar/' + stored.handle}>Desafiar</a>
        </div>}
      </div>
      {draft && <p className="profile-preview">Vista previa</p>}
      {display.bio && <p className="profile-bio">{display.bio}</p>}
      {favorites.length > 0 && <ul className="profile-tags">{favorites.map((item,index) => <li key={item + ':' + index}>{item}</li>)}</ul>}
      {display.badges.length > 0 && <ul className="profile-tags profile-badges" aria-label="Insignias destacadas">
        {display.badges.map(badge => <li key={badge}>{cosmetics[badge]?.badge}</li>)}
      </ul>}
      {(favouriteCharacter || display.favoriteFilm || display.favoriteSeries) && <div className="favourites">
        {favouriteCharacter && <figure><Art id={favouriteCharacter.id} title={favouriteCharacter.name} shape="portrait" decorative /><figcaption>{favouriteCharacter.name}</figcaption></figure>}
        {[display.favoriteFilm, display.favoriteSeries].map(title => title && <figure key={title}><Art title={title} decorative /></figure>)}
      </div>}
      <label className="profile-progress">Experiencia <strong>{profile.xp} XP</strong>
        <progress value={profile.xp - floor} max={next - floor} /><small>{next - profile.xp} XP para el siguiente nivel</small>
      </label>
    </article>
    {draft && <form className="panel profile-form" onSubmit={submit}>
      <h3>Editar perfil</h3>
      <button type="button" className="secondary profile-span" disabled={busy} onClick={surprise}>🎲 Sorpréndeme con un estilo</button>
      <details className="profile-span"><summary>Elegir un personaje como avatar</summary>
        <div className="profile-picker">{characters.map(item => <button key={item.id} type="button" disabled={busy} aria-label={'Avatar de ' + item.name}
          onClick={() => void pickImage(photoOf(item.id)!, 'avatarImage')}><Art id={item.id} title={item.name} shape="portrait" decorative /></button>)}</div>
      </details>
      <details className="profile-span"><summary>Elegir un cartel como portada</summary>
        <div className="profile-picker posters-picker">{[...films.map(film => String(film[0])), ...works.map(item => item.title)].filter(posterOf).map(title =>
          <button key={title} type="button" disabled={busy} aria-label={'Portada de ' + title}
            onClick={() => void pickImage(posterOf(title)!, 'coverImage')}><Art title={title} decorative /></button>)}</div>
      </details>
      <label>Nombre visible<input value={draft.displayName} maxLength={40} onChange={event => change('displayName',event.target.value)} /></label>
      <label>@Usuario<input value={draft.handle} required pattern="[A-Za-z0-9_]{3,24}" maxLength={24} onChange={event => change('handle',event.target.value)} /></label>
      <label className="profile-span">Biografía<textarea value={draft.bio} maxLength={280} rows={3} onChange={event => change('bio',event.target.value)} /></label>
      <label>Avatar<select value={draft.showAvatar ? draft.avatar : ''} onChange={event => {
        const avatar = event.target.value as Style['avatar'] | ''
        setDraft(previous => previous && { ...previous, avatar: avatar || previous.avatar, showAvatar: Boolean(avatar) })
      }}>
        <option value="">Sin avatar</option>
        {Object.entries(avatarLabels).map(([id,label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label>Portada<select value={draft.showCover ? draft.cover : ''} onChange={event => {
        const cover = event.target.value as Style['cover'] | ''
        setDraft(previous => previous && { ...previous, cover: cover || previous.cover, showCover: Boolean(cover) })
      }}>
        <option value="">Sin portada</option>
        {Object.entries(covers).map(([id,label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <div><label>Imagen de avatar<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
        void changeImage(event.target.files?.[0],'avatarImage'); event.target.value = ''
      }} /></label>{draft.avatarImage && <button type="button" disabled={busy} onClick={() => change('avatarImage',null)}>Quitar imagen de avatar</button>}</div>
      <div><label>Imagen de portada<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
        void changeImage(event.target.files?.[0],'coverImage'); event.target.value = ''
      }} /></label>{draft.coverImage && <button type="button" disabled={busy} onClick={() => change('coverImage',null)}>Quitar imagen de portada</button>}</div>
      <label>Color de acento<select value={draft.accent} onChange={event => change('accent',event.target.value as Style['accent'])}>
        {Object.entries(accentLabels).map(([id,label]) => <option value={id} key={id}>{label}</option>)}
      </select></label>
      <label>Personaje favorito<select value={draft.favoriteCharacter ?? ''} onChange={event => change('favoriteCharacter',event.target.value || null)}>
        <option value="">Sin elegir</option>{characters.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>Película favorita<select value={draft.favoriteFilm ?? ''} onChange={event => change('favoriteFilm',event.target.value || null)}>
        <option value="">Sin elegir</option>{filmChoices.map(title => <option key={title}>{title}</option>)}
      </select></label>
      <label>Serie favorita<select value={draft.favoriteSeries ?? ''} onChange={event => change('favoriteSeries',event.target.value || null)}>
        <option value="">Sin elegir</option>{works.filter(item => item.kind === 'series').map(item => <option key={item.title}>{item.title}</option>)}
      </select></label>
      <label>Título<select value={draft.titleReward ?? ''} onChange={event => change('titleReward',event.target.value as Reward || null)}>
        <option value="">Sin título</option>{options.map(reward => <option value={reward} key={reward}>{cosmetics[reward].title}</option>)}
      </select></label>
      <label>Marco<select value={draft.frameReward ?? ''} onChange={event => change('frameReward',event.target.value as Reward || null)}>
        <option value="">Sin marco</option>{options.map(reward => <option value={reward} key={reward}>{cosmetics[reward].frame}</option>)}
      </select></label>
      <details className="profile-span"><summary>Minijuegos favoritos · {draft.favoriteGames.length}/5</summary>
        <div className="profile-game-options">{catalog.filter(([game]) => playable.has(game)).map(([game,name]) =>
          <label className="game-toggle" key={game}><input type="checkbox" checked={draft.favoriteGames.includes(game)}
            disabled={!draft.favoriteGames.includes(game) && draft.favoriteGames.length >= 5} onChange={() => toggleGame(game)} />{name}</label>)}</div>
      </details>
      <fieldset className="profile-span profile-privacy"><legend>Visibilidad</legend>
        {([
          ['shareWithFriends','Mostrar mi perfil a mis amistades'],
          ['activityFriends','Mostrar actividad a mis amistades'], ['statsFriends','Mostrar estadísticas a mis amistades'],
          ['duelsFriends','Mostrar historial de duelos a mis amistades'],
        ] as const).map(([key,label]) => <label className="game-toggle" key={key}>
          <input type="checkbox" checked={draft[key]} onChange={event => change(key,event.target.checked)} />{label}
        </label>)}
      </fieldset>
      <button className="primary" disabled={busy}>{preparingImage ? 'Preparando imagen…' : 'Guardar perfil'}</button>
    </form>}
    {saveError && <p className="panel" role="alert">{saveError}</p>}
    {message && <p role="status">{message}</p>}
    <nav className="friends-actions" aria-label="Secciones del perfil">
      {Object.entries(sectionLabels).map(([key,label]) => <button key={key} type="button" className={section === key ? 'primary' : 'secondary'}
        aria-pressed={section === key} onClick={() => setSection(key as Section)}>{label}</button>)}
    </nav>
    {section === 'summary' && <>
      {profile.canSeeActivity === false ? <section className="panel game-panel"><p>Actividad privada.</p></section> : <>
        {profile.own && nextMilestone && <section className="panel"><h3>Próximo logro</h3>
          <p>{nextMilestone.title} · {nextMilestone.progress}/{nextMilestone.goal}</p>
          <progress value={nextMilestone.progress} max={nextMilestone.goal} aria-label={nextMilestone.title} /></section>}
        <section className="panel game-panel"><h3>Racha</h3><p>{profile.streak ?? 0} días · Mejor racha {profile.bestStreak ?? 0}</p></section>
        <section className="panel profile-history"><h3>Actividad reciente</h3>
          {profile.recent?.length ? <ul>{profile.recent.map(item => <li key={item.game + item.day}>
            <span>{titleForGame(item.game)} <time dateTime={item.day}>{visibleDate.format(new Date(item.day))}</time></span><strong>{item.points} pts</strong>
          </li>)}</ul> : <p>{profile.own ? <>Completa un <a href="#diario">diario competitivo</a> para conseguir tu primer resultado.</> : 'Aún no hay partidas competitivas completadas.'}</p>}
        </section>
      </>}
      {profile.canSeeStats !== false && records.length > 0 && <section className="panel profile-history"><h3>Récords personales</h3>
        <ul>{records.map(item => <li key={item.game}><span>{titleForGame(item.game)}</span><strong>{item.best} pts</strong></li>)}</ul>
      </section>}
    </>}
    {section === 'stats' && <>
      <section className="panel profile-history"><h3>Resultados por juego</h3>
        {profile.canSeeStats === false ? <p>Estadísticas privadas.</p> : profile.byGame?.length
          ? <ul>{profile.byGame.map(item => <li key={item.game}><span>{titleForGame(item.game)}<small> · {item.games} partidas · {item.hits}/{item.total} aciertos</small></span><strong>{item.best} pts</strong></li>)}</ul>
          : <p>Todavía no hay resultados por juego.</p>}
      </section>
      {profile.own && extra && extra.rivals.length > 0 && <section className="panel profile-history"><h3>Cara a cara con amigos</h3>
        <ul>{extra.rivals.map(item => <li key={item.handle}><a href={'#perfil/' + item.handle}>@{item.handle}</a><strong>{item.wins} V · {item.losses} D · {item.draws} E</strong></li>)}</ul>
      </section>}
      <section className="panel game-panel"><h3>Balance de duelos</h3>
        {profile.duels ? <p>{profile.duels.wins} victorias · {profile.duels.losses} derrotas · {profile.duels.draws} empates</p> : <p>Historial de duelos privado.</p>}
      </section>
    </>}
    {section === 'awards' && <>
      <section className="panel game-panel"><h3>Insignias</h3>
        {profile.own ? options.length ? <ul className="social-list">{options.map(badge => {
          const selected = display.badges.includes(badge)
          return <li key={badge}><strong>{cosmetics[badge].badge}</strong><button disabled={busy || (!selected && display.badges.length >= 3)} onClick={() => toggleBadge(badge)}>
            {selected ? 'Retirar insignia' : 'Destacar insignia'}
          </button></li>
        })}</ul> : <p>Completa un diario para desbloquear tu primera insignia.</p> : <p>{display.badges.map(badge => cosmetics[badge]?.badge).join(' · ') || 'Aún no hay insignias destacadas.'}</p>}
      </section>
      {profile.own && rewards && <Collection rewards={rewards} banner={extra?.banner ?? null} busy={busy} choose={code => void chooseBanner(code)} />}
    </>}
  </section>
}
