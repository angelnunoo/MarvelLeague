import { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Clock3, Clapperboard, Film, Gamepad2, House, Shield, Trophy, UserRound, UsersRound, Zap } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { catalog, playable, type GameId } from './catalog'
import { nextMadridDay } from './engine'
import { Practice } from './Practice'
import { Account } from './Account'
import { Daily } from './Daily'
import { Friends } from './Friends'
import { SocialBoard } from './SocialBoard'
import { ChallengeInbox, FriendComparison, InviteFriend, SocialNotifications } from './Challenges'
import { PlayerStatus, type PlayerSummary } from './PlayerStatus'
import { SecuritySettings } from './SecuritySettings'
import { Install } from './Install'
import { finishAuthCallback, hasAuthFragment, isAuthCallback, supabase } from './supabase'
import './styles.css'
import './game-profile.css'
import './arena.css'
import './polish.css'
import './redesign.css'
import './vivid.css'
import { MyFilms } from './MyFilms'
import { savedWatched } from './SpoilerSettings'
import { characters } from './content/catalogue'
import { Today, gameName } from './Today'
import { IdentityChip } from './IdentityChip'
import { Universe } from './Universe'
import { Art, gameLook } from './art'
import { Profile } from './Profile'
import { Rooms } from './Rooms'
import { Chat, useInbox } from './Chat'
import { Admin } from './Admin'
import { Alliances } from './Alliances'
import { Tournaments } from './Tournaments'

const destinations = [
  ['inicio', 'Inicio', House], ['juegos', 'Minijuegos', Gamepad2], ['diario', 'Hoy', CalendarDays],
  ['clasificacion', 'Clasificación', Trophy], ['amigos', 'Amigos', UsersRound], ['cuenta', 'Cuenta', UserRound],
] as const
const getRoute = () => isAuthCallback && (!location.hash || location.hash.includes('=')) ? 'cuenta' : location.hash.slice(1) || 'inicio'
const recoveryKey = 'marvelleague:password-recovery'
const clearRecovery = () => sessionStorage.removeItem(recoveryKey)

function Countdown() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    let deadline = nextMadridDay(new Date())
    const tick = () => {
      const now = Date.now()
      if (now >= deadline) deadline = nextMadridDay(new Date(now))
      setSeconds(Math.floor((deadline - now) / 1000))
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  return <span className="countdown"><Clock3 size={15} />{[Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(value => String(value).padStart(2, '0')).join(':')}</span>
}

function Ranking() {
  const [amongFriends, setAmongFriends] = useState(true)
  const [state, setState] = useState<{ handle: string; points: number }[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    if (!supabase) return
    void supabase.rpc(amongFriends ? 'ml_friends_ranking' : 'ml_ranking').then(result => {
      if (!active) return
      if (result.error) setError(result.error.message)
      else setState(result.data)
    })
    return () => { active = false }
  }, [amongFriends])
  return <section className="panel game-panel">
    <h2>Clasificación mensual</h2>
    <label className="game-toggle"><input checked={amongFriends} type="checkbox" onChange={event => { setState(undefined); setError(''); setAmongFriends(event.target.checked) }} /> Solo amistades</label>
    {!supabase ? <p>Configura Supabase para consultar la clasificación.</p> : error ? <p role="status">{error}</p> : !state ? <p>Cargando…</p> : state.length === 0 ? <p>Este mes todavía no hay puntuaciones.</p> :
      <ol className="ranking">{state.map(row => <li key={row.handle}><span>{row.handle}</span><strong>{row.points} pts</strong></li>)}</ol>}
  </section>
}

function App() {
  const [route, setRoute] = useState(getRoute)
  const [session, setSession] = useState<Session | null>(null)
  const [recoveryUser, setRecoveryUser] = useState(() => sessionStorage.getItem(recoveryKey))
  const [callbackPending, setCallbackPending] = useState(isAuthCallback)
  const [callbackMessage, setCallbackMessage] = useState('')
  const [newProfile, setNewProfile] = useState(false)
  const recovery = Boolean(session && recoveryUser === session.user.id)
  const finishRecovery = () => {
    clearRecovery()
    setRecoveryUser(null)
  }
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    const navigate = () => {
      if (hasAuthFragment(location.hash)) {
        location.reload()
        return
      }
      setRoute(getRoute())
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', navigate)
    const listen = supabase?.auth.onAuthStateChange((event, next) => {
      if (!next) { setSummary(undefined); setNewProfile(false) }
      setSession(next)
      const storedRecovery = sessionStorage.getItem(recoveryKey)
      if (event === 'SIGNED_OUT' || (next && storedRecovery && next.user.id !== storedRecovery)) {
        clearRecovery()
        setRecoveryUser(null)
      }
      if (event === 'PASSWORD_RECOVERY' && next) {
        sessionStorage.setItem(recoveryKey, next.user.id)
        setRecoveryUser(next.user.id)
        if (!isAuthCallback) location.hash = 'cuenta'
      }
    })
    let active = true
    if (isAuthCallback) void finishAuthCallback().then(result => {
      if (!active) return
      if (result.recoveryUser) {
        sessionStorage.setItem(recoveryKey, result.recoveryUser)
        setRecoveryUser(result.recoveryUser)
      }
      setCallbackMessage(result.message)
      setCallbackPending(false)
      setRoute('cuenta')
    })
    return () => { active = false; removeEventListener('hashchange', navigate); listen?.data.subscription.unsubscribe() }
  }, [])
  const [revision, setRevision] = useState(0)
  const [summary, setSummary] = useState<{ user: string; revision: number; player: PlayerSummary | null; error?: string }>()
  const user = session?.user.id
  const currentSummary = summary?.user === user && summary?.revision === revision ? summary : undefined
  const player = currentSummary?.player ?? null
  // La cabecera conserva el último nombre y favorito mientras se vuelve a pedir el resumen.
  const me = summary?.user === user ? summary?.player : undefined
  const refreshPlayer = (openEditor = false) => {
    if (openEditor) setNewProfile(true)
    setRevision(value => value + 1)
  }
  useEffect(() => {
    let active = true
    if (!user || !supabase) return
    void supabase.rpc('ml_player_summary').then(({ data, error }) => {
      if (active) setSummary({ user, revision, player: error ? null : data, error: error?.message })
    })
    return () => { active = false }
  }, [user, route, revision])
  const game = catalog.find(([id]) => route === `juego/${id}`)
  const universePath = /^universo(?:\/(.+))?$/.exec(route)?.[1] ?? (route === 'universo' ? '' : undefined)
  const friendHandle = /^perfil\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const roomMode = game?.[0] === 'last-standing' || game?.[0] === 'boss-battle' ? game[0] : undefined
  const chatHandle = /^chat\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const inbox = useInbox(session?.user.id)
  const friendsTab = /^(amigos(?:\/(?:retos|ranking|esta-semana))?)$/.exec(route)?.[1]
  const linkedRoom = /^salas\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/.exec(route)?.[1]
  const challengeHandle = /^retar\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const comparisonHandle = /^comparar\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const dailyGame = /^diario\/([a-z-]+)$/.exec(route)?.[1]
  // El destacado rota cada día entre Guesser, Emoji y Quiz.
  const spotlight = ['guesser', 'emoji', 'quiz'][Math.floor(nextMadridDay(new Date()) / 86400000) % 3]
  const section = game ? 'juegos' : dailyGame ? 'diario' : friendHandle || chatHandle || friendsTab || linkedRoom || challengeHandle || comparisonHandle || (route === 'salas' || route === 'alianzas' || route === 'torneos') ? 'amigos' : route
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    addEventListener('online', update)
    addEventListener('offline', update)
    return () => { removeEventListener('online', update); removeEventListener('offline', update) }
  }, [])
  const home = route === 'inicio'
  const showCatalog = home || route === 'juegos'
  const list = catalog.filter(([id]) => !available || playable.has(id))
    .sort((a,b) => a[3].localeCompare(b[3],'es') || a[1].localeCompare(b[1],'es'))
  useEffect(() => {
    if (!game || !playable.has(game[0]) || roomMode) return
    try { localStorage.setItem('ml-last-practice', game[0]) } catch { /* Optional preference */ }
  }, [game, roomMode])
  const last = catalog.find(([id]) => {
    try { return playable.has(id) && localStorage.getItem('ml-last-practice') === id }
    catch { return false }
  })

  return <div className="shell">
    <a className="skip" href="#contenido" onClick={event => { event.preventDefault(); document.getElementById('contenido')?.focus() }}>Saltar al contenido</a>
    <aside className="sidebar">
      <a className="brand" href="#inicio"><img src="/mark.svg" width="38" height="38" alt="" /><span>MARVEL<strong>LEAGUE</strong></span></a>
      <nav aria-label="Principal">{destinations.map(([id, title, Icon]) => <a href={`#${id}`} key={id} aria-current={section === id ? 'page' : undefined}><Icon size={19} /><span>{title}</span></a>)}</nav>
      <a className="universe-link" href="#universo"><Film size={19} /> Universo</a>
      <a className="universe-link" href="#mis-peliculas"><Clapperboard size={19} /> Mis películas</a>
      <div className="sidebar-footer"><Shield size={17} /> Proyecto de fans independiente</div>
    </aside>
    <div className="page">
      <header className="top"><div className="top-label"><img src="/mark.svg" width="27" height="27" alt="" /> <span>MARVELLEAGUE</span></div><a className="top-universe" href="#universo" aria-current={universePath !== undefined ? 'page' : undefined}><Film size={17} /> Universo</a><a href="#cuenta" className="identity"><IdentityChip name={session ? me?.displayName || me?.handle || 'Mi cuenta' : 'Invitado'} favorite={session ? me?.favoriteCharacter : null} /><ChevronRight size={14} /></a></header>
      <main id="contenido" tabIndex={-1}>
        {!online && <p className="network" role="alert">Sin conexión. Puedes seguir practicando. Las partidas de liga necesitan conexión.</p>}
        {home && <>
          <section className="hero">
            <Art title={gameName(spotlight)} shape="cover" hue={gameLook(spotlight)[1]} decorative />
            <div className="hero-content">
              <p className="eyebrow"><span className="dot" /> LA LIGA DEL UCM</p>
              <h1>El reto<br /><em>de hoy</em></h1>
              <p>{session ? 'Una partida puntuable por juego. La liga se renueva a medianoche.' : 'Crea tu cuenta para competir o practica gratis sin ella.'}</p>
              <div className="hero-actions"><a className="primary" href={'#diario/' + spotlight}><Zap size={17} /> Jugar al reto de hoy <ArrowRight size={17} /></a><a className="secondary" href="#juegos">Explorar minijuegos</a></div>
            </div>
          </section>
          <section className="seen-banner" aria-label="Mis películas">
            <div><h2>¿Qué has visto?</h2><p>{savedWatched().length ? savedWatched().length + ' obras marcadas: los minijuegos se basan en ellas.' : 'Marca tus películas y series y juega solo con lo que conoces.'}</p></div>
            <a className="primary" href="#mis-peliculas"><Clapperboard size={17} /> Elegir mis películas</a>
          </section>
          <ul className="hero-strip" aria-label="Personajes destacados">{characters.slice(0, 16).map(item => <li key={item.id}><Art id={item.id} title={item.name} shape="portrait" decorative />{item.name}</li>)}</ul>
          {session && player && <PlayerStatus key={session.user.id} player={player} />}
          {session && <><Today key={'today:' + session.user.id} compact /><ChallengeInbox key={'inbox:' + session.user.id} onlyPending />
            <p className="friends-actions"><a className="secondary" href="#diario">Todos los retos de hoy</a><a className="secondary" href="#amigos/esta-semana">Amigos · Esta semana</a></p></>}
          <div className="daily-strip"><div className="small-icon"><CalendarDays size={21} /></div><div><strong>Próximo reinicio diario</strong><small>Medianoche de España peninsular</small></div><Countdown /></div>
        </>}
        {showCatalog && <section className="library" aria-labelledby="library-title">
          <div className="section-title"><div><p className="eyebrow">CATÁLOGO</p>{home ? <h2 id="library-title">Minijuegos</h2> : <h1 id="library-title">Minijuegos</h1>}</div>
          <label className="filter"><input type="checkbox" checked={available} onChange={event => setAvailable(event.target.checked)} /> Solo disponibles</label></div>
          {last && <a className="secondary resume" href={'#juego/' + last[0]}>Volver a {last[1]} <ArrowRight size={16}/></a>}
          {[...new Set(list.map(item => item[3]))].map(genre => <div key={genre}>
          <h3 className="genre">{genre}</h3>
          <div className="cards">{list.filter(item => item[3] === genre).map(([id, title, description, genre]) => {
            const ready = playable.has(id)
            const [Icon, hue] = gameLook(id)
            const body = <><div className="card-top"><span className="card-icon"><Icon size={25} /></span><span>{genre}</span></div><h4>{title}</h4><p>{description}</p><div className="card-footer">{ready ? id === 'boss-battle' || id === 'last-standing' ? 'Sala privada' : 'Jugar · Práctica' : 'Faltan imágenes autorizadas'}{ready && <ArrowRight size={17} />}</div></>
            return ready ? <a key={id} className="card" data-genre={genre} style={{ '--tone': hue } as CSSProperties} href={`#juego/${id}`}>{body}</a> : <article key={id} className="card pending">{body}</article>
          })}</div>
          </div>)}
        </section>}
        {game && playable.has(game[0]) && <><a href="#juegos" className="back"><ArrowLeft size={17} /> Minijuegos</a><h1>{game[1]}</h1><p className="intro">{game[2]} · {roomMode ? 'Sala privada' : 'Práctica'}</p>{roomMode ? session ? <Rooms key={session.user.id + roomMode} playerId={session.user.id} initialMode={roomMode} /> : <section className="panel game-panel"><p>Inicia sesión para jugar en una sala privada.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section> : <Practice key={game[0]} game={game[0] as GameId} />}</>}
        {route === 'mis-peliculas' && <><h1>Mis películas</h1><MyFilms /></>}
        {universePath !== undefined && <><h1>Universo</h1><Universe path={universePath} /></>}
        {(route === 'diario' || dailyGame) && <><div className="section-title"><h1>Hoy</h1><Countdown /></div>{session ? <>
          {dailyGame ? <><a href="#diario" className="back"><ArrowLeft size={17} /> Retos de hoy</a><Daily key={session.user.id + dailyGame} initial={dailyGame} /></>
            : <><Today key={session.user.id} /><Daily key={'daily:' + session.user.id} /></>}
        </> : <section className="panel game-panel"><h2>Necesitas una cuenta</h2><p>Inicia sesión con tu cuenta para puntuar en el desafío diario.</p><a className="primary" href="#cuenta">Ir a mi cuenta <ArrowRight size={17} /></a></section>}</>}
        {route === 'clasificacion' && <><h1>Clasificación</h1>{session ? <Ranking key={session.user.id} /> : <section className="panel"><p>Inicia sesión para ver la clasificación.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section>}</>}
        {(route === 'salas' || linkedRoom) && <><a href="#amigos/retos" className="back"><ArrowLeft size={17} /> Retos</a><h1>Salas privadas</h1>{session ? <Rooms key={session.user.id + (linkedRoom ?? '')} playerId={session.user.id} initialRoomId={linkedRoom} /> : <section className="panel game-panel"><p>Inicia sesión con tu cuenta.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section>}</>}
        {challengeHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Desafiar a un amigo</h1>{session ? <InviteFriend key={session.user.id + challengeHandle} handle={challengeHandle} /> : <a className="primary" href="#cuenta">Ir a mi cuenta</a>}</>}
        {comparisonHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Comparar</h1>{session ? <FriendComparison key={session.user.id + comparisonHandle} handle={comparisonHandle} /> : <a className="primary" href="#cuenta">Ir a mi cuenta</a>}</>}
        {route === 'torneos' && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Torneos</h1>{session ? <Tournaments key={session.user.id} playerId={session.user.id} /> : <p>Inicia sesión con tu cuenta.</p>}</>}
        {route === 'alianzas' && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Alianzas</h1>{session ? <Alliances key={session.user.id} /> : <p>Inicia sesión con tu cuenta.</p>}</>}
        {friendsTab && <>
          <h1>Amigos</h1>
          <nav className="friends-actions group-tabs" aria-label="Apartado de amigos">
            {[['amigos', 'Amigos'], ['amigos/retos', 'Retos'], ['amigos/ranking', 'Ranking'], ['amigos/esta-semana', 'Esta semana']].map(([path, label]) =>
              <a className={path === friendsTab ? 'primary' : 'secondary'} aria-current={path === friendsTab ? 'page' : undefined} key={path} href={'#' + path}>{label}</a>)}
          </nav>
          {session ? <>
            <SocialNotifications key={session.user.id} />
            {friendsTab === 'amigos' && <><Friends key={session.user.id} />{inbox.length > 0 && <section className="panel game-panel"><h2>Mensajes pendientes</h2><ul className="social-list">{inbox.map(item => <li key={item.handle}><a href={'#chat/' + item.handle}>{item.handle} · {item.pending}</a></li>)}</ul></section>}</>}
            {friendsTab === 'amigos/retos' && <>
              <section className="panel game-panel"><h2>Retos del grupo</h2><div className="friends-actions"><a className="secondary" href="#salas">Salas privadas</a><a className="secondary" href="#alianzas">Alianzas</a><a className="secondary" href="#torneos">Torneos</a></div></section>
              <ChallengeInbox key={session.user.id} />
              <Rooms key={session.user.id} playerId={session.user.id} />
            </>}
            {friendsTab === 'amigos/ranking' && <SocialBoard key={session.user.id + 'month'} period="month" />}
            {friendsTab === 'amigos/esta-semana' && <SocialBoard key={session.user.id + 'week'} period="week" />}
          </> : <section className="panel game-panel"><p>Inicia sesión para abrir el grupo.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section>}
        </>}
        {chatHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Mensajes</h1>{session ? <Chat key={session.user.id + chatHandle} handle={chatHandle} playerId={session.user.id} /> : <p>Inicia sesión para acceder a la conversación.</p>}</>}
        {friendHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Perfil</h1>{session ? <Profile key={session.user.id + friendHandle} handle={friendHandle} /> : <p>Inicia sesión para ver este perfil.</p>}</>}
        {route === 'admin' && <><h1>Administración</h1>{session ? <Admin key={session.user.id} /> : <p>Inicia sesión con la cuenta administradora.</p>}</>}
        {route === 'cuenta' && <><h1>Mi cuenta</h1>{callbackPending ? <p role="status">Validando enlace de acceso…</p> : <>
          {callbackMessage && <p className="panel" role="status">{callbackMessage}</p>}
          {session?.user.email?.toLowerCase() === 'angelnuunoo@gmail.com' && !recovery && <a className="secondary hint-button" href="#admin">Panel de administración</a>}
          {session && player && !recovery && <Profile key={'profile:' + session.user.id} startEditing={newProfile} onSaved={(handle, name, favorite) => {
            setNewProfile(false)
            setSummary(previous => previous?.player ? { ...previous, player: { ...previous.player, handle, displayName: name, favoriteCharacter: favorite } } : previous)
          }} />}
          <Account session={session} recovery={recovery} finishRecovery={finishRecovery} player={player} profileLoading={!currentSummary} profileError={currentSummary?.error} refreshPlayer={refreshPlayer} />
          {session && !recovery && <SecuritySettings key={'security:' + session.user.id} />}
        </>}</>}
        {universePath === undefined && !dailyGame && !chatHandle && !friendHandle && !friendsTab && !linkedRoom && !challengeHandle && !comparisonHandle && !showCatalog && !(game && playable.has(game[0])) && !['mis-peliculas', 'diario', 'clasificacion', 'cuenta', 'salas', 'admin', 'alianzas', 'torneos'].includes(route) && <section className="panel"><h1>Página no disponible</h1><a className="primary" href="#inicio">Volver a inicio</a></section>}
        <footer><p><a href="#universo">Personajes, películas y series</a> · <a href="#mis-peliculas">Mis películas</a></p><p>MarvelLeague · Proyecto de fans independiente</p><Install /></footer>
      </main>
    </div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}
