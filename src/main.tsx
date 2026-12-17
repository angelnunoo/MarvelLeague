import { Challenges } from './Challenges'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Activity, ArrowLeft, ArrowRight, BookOpen, CalendarDays, ChevronRight, Clock3, Crosshair, Gamepad2, Grid2X2, House, Layers, Shield, Sparkles, Trophy, UserRound, UsersRound, Zap } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { catalog, playable, type GameId } from './catalog'
import { nextMadridDay } from './engine'
import { Practice } from './Practice'
import { Account } from './Account'
import { Daily } from './Daily'
import { Friends } from './Friends'
import { PlayerStatus, type PlayerSummary } from './PlayerStatus'
import { SecuritySettings } from './SecuritySettings'
import { Install } from './Install'
import { supabase } from './supabase'
import './styles.css'
import './game-profile.css'
import './arena.css'
import { Profile } from './Profile'
import { Rooms } from './Rooms'
import { Chat, useInbox } from './Chat'
import { Admin } from './Admin'
import { Alliances } from './Alliances'
import { Tournaments } from './Tournaments'

const destinations = [
  ['inicio', 'Inicio', House], ['juegos', 'Minijuegos', Gamepad2], ['diario', 'Diario', CalendarDays],
  ['clasificacion', 'Clasificación', Trophy], ['amigos', 'Amigos', UsersRound], ['cuenta', 'Cuenta', UserRound],
] as const
const icons = [Crosshair, Grid2X2, Layers, Clock3, BookOpen, Shield, Sparkles, Zap, Activity]
const getRoute = () => location.hash.slice(1) || 'inicio'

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
  const [recovery, setRecovery] = useState(false)
  const [online,setOnline] = useState(()=>navigator.onLine)
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    const navigate = () => { setRoute(getRoute()); window.scrollTo(0, 0) }
    const updateNetwork=()=>setOnline(navigator.onLine)
    addEventListener('online',updateNetwork)
    addEventListener('offline',updateNetwork)
    addEventListener('hashchange', navigate)
    const listen = supabase?.auth.onAuthStateChange((event, next) => {
      if (!next) setPlayer(null)
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); location.hash = 'cuenta' }
    })
    return () => { removeEventListener('online',updateNetwork); removeEventListener('offline',updateNetwork); removeEventListener('hashchange', navigate); listen?.data.subscription.unsubscribe() }
  }, [])
  const [player, setPlayer] = useState<PlayerSummary | null>(null)
  const [adminId, setAdminId] = useState<string>()
  const canAdmin = !!session && adminId === session.user.id
  useEffect(() => {
    if (!session || !supabase) return
    let active = true
    void supabase.rpc('ml_admin_access').then(({ data }) => {
      if (active) setAdminId(data === true ? session.user.id : undefined)
    })
    return () => { active = false }
  }, [session])
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true
    if (!session || !supabase) return
    void supabase.rpc('ml_player_summary').then(({ data, error }) => {
      if (active && !error) setPlayer(data)
    })
    return () => { active = false }
  }, [session, route, revision])
  const game = catalog.find(([id]) => route === `juego/${id}`)
  const friendHandle = /^perfil\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const roomMode = game?.[0] === 'last-standing' || game?.[0] === 'boss-battle' ? game[0] : undefined
  const chatHandle = /^chat\/([A-Za-z0-9_]{3,24})$/.exec(route)?.[1]
  const inbox = useInbox(session?.user.id)
  const duelId = /^salas[/]([a-f0-9-]{36})$/.exec(route)?.[1]
  const section = game ? 'juegos' : duelId || friendHandle || chatHandle || (route === 'salas' || route === 'alianzas' || route === 'torneos') ? 'amigos' : route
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
      <div className="sidebar-footer"><Shield size={17} /> Proyecto de fans independiente</div>
    </aside>
    <div className="page">
      <header className="top"><div className="top-label"><img src="/mark.svg" width="27" height="27" alt="" /> <span>MARVELLEAGUE</span></div><a href="#cuenta" className="identity"><UserRound size={16} /><span>{session ? 'Mi cuenta' : 'Invitado'}</span><ChevronRight size={14} /></a></header>
      <main id="contenido" tabIndex={-1}>
        {!online && <p className="network" role="alert">Sin conexión. Puedes seguir practicando. Las partidas de liga necesitan conexión.</p>}
        {home && <>
          <section className="hero">
            <div className="orbit" aria-hidden="true"><div className="orbit-inner"><span>✦</span></div></div>
            <div className="hero-content">
              <p className="eyebrow"><span className="dot" /> LA LIGA DEL UCM</p>
              <h1>El reto<br /><em>de hoy</em></h1>
              <p>{session ? 'Una partida puntuable por juego. La liga se renueva a medianoche.' : 'Entra con invitación para competir o practica gratis sin cuenta.'}</p>
              <div className="hero-actions"><a className="primary" href="#diario"><Zap size={17} /> Jugar al reto de hoy <ArrowRight size={17} /></a><a className="secondary" href="#juegos">Explorar minijuegos</a></div>
            </div>
          </section>
          {session && player && <PlayerStatus key={session.user.id} player={player} />}
          <div className="daily-strip"><div className="small-icon"><CalendarDays size={21} /></div><div><strong>Próximo reinicio diario</strong><small>Medianoche de España peninsular</small></div><Countdown /></div>
        </>}
        {(home || route === 'amigos') && session && player && <Challenges key={session.user.id} home={home} />}
        {showCatalog && <section className="library" aria-labelledby="library-title">
          <div className="section-title"><div><p className="eyebrow">CATÁLOGO</p>{home ? <h2 id="library-title">Minijuegos</h2> : <h1 id="library-title">Minijuegos</h1>}</div>
          <label className="filter"><input type="checkbox" checked={available} onChange={event => setAvailable(event.target.checked)} /> Solo disponibles</label></div>
          {last && <a className="secondary resume" href={'#juego/' + last[0]}>Volver a {last[1]} <ArrowRight size={16}/></a>}
          <div className="cards">{list.map(([id, title, description, genre]) => {
            const ready = playable.has(id)
            const Icon = icons[catalog.findIndex(item => item[0] === id) % icons.length]
            const body = <><div className="card-top"><span className="card-icon"><Icon size={25} /></span><span>{genre}</span></div><h3>{title}</h3><p>{description}</p><div className="card-footer">{ready ? id === 'boss-battle' || id === 'last-standing' ? 'Sala privada' : 'Jugar · Práctica' : 'Faltan imágenes autorizadas'}{ready && <ArrowRight size={17} />}</div></>
            return ready ? <a key={id} className="card" data-genre={genre} href={`#juego/${id}`}>{body}</a> : <article key={id} className="card pending">{body}</article>
          })}</div>
        </section>}
        {game && playable.has(game[0]) && <><a href="#juegos" className="back"><ArrowLeft size={17} /> Minijuegos</a><h1>{game[1]}</h1><p className="intro">{game[2]} · {roomMode ? 'Sala privada' : 'Práctica'}</p>{roomMode ? session ? <Rooms key={session.user.id + roomMode} playerId={session.user.id} initialMode={roomMode} /> : <section className="panel game-panel"><p>Inicia sesión con tu invitación para jugar en una sala privada.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section> : <Practice key={game[0]} game={game[0] as GameId} />}</>}
        {route === 'diario' && <><div className="section-title"><h1>Desafíos diarios</h1><Countdown /></div>{session ? <Daily key={session.user.id} /> : <section className="panel game-panel"><h2>Acceso con invitación</h2><p>Inicia sesión con una cuenta invitada para puntuar en el desafío diario.</p><a className="primary" href="#cuenta">Ir a mi cuenta <ArrowRight size={17} /></a></section>}</>}
        {route === 'clasificacion' && <><h1>Clasificación</h1>{session ? <Ranking key={session.user.id} /> : <section className="panel"><p>Inicia sesión con tu invitación para ver la clasificación.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section>}</>}
        {(duelId || route === 'salas') && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Salas privadas</h1>{session ? <Rooms requested={duelId} key={session.user.id + route} playerId={session.user.id} /> : <section className="panel game-panel"><p>Inicia sesión con una cuenta invitada.</p><a className="primary" href="#cuenta">Ir a mi cuenta</a></section>}</>}
        {route === 'torneos' && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Torneos</h1>{session ? <Tournaments key={session.user.id} playerId={session.user.id} /> : <p>Inicia sesión con una cuenta invitada.</p>}</>}
        {route === 'alianzas' && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Alianzas</h1>{session ? <Alliances key={session.user.id} /> : <p>Inicia sesión con una cuenta invitada.</p>}</>}
        {route === 'amigos' && <><div className="section-title"><h1>Amigos</h1><div className="friends-actions"><a className="secondary" href="#salas">Salas privadas</a><a className="secondary" href="#alianzas">Alianzas</a><a className="secondary" href="#torneos">Torneos</a></div></div>{session ? <><Friends key={session.user.id} />{inbox.length > 0 && <section className="panel game-panel"><h2>Mensajes pendientes</h2><ul className="social-list">{inbox.map(item => <li key={item.handle}><a href={'#chat/' + item.handle}>{item.handle} · {item.pending}</a></li>)}</ul></section>}</> : <section className='panel game-panel'><p>Inicia sesión con tu invitación para buscar amigos.</p><a className='primary' href='#cuenta'>Ir a mi cuenta</a></section>}</>}
        {chatHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Mensajes</h1>{session ? <Chat key={session.user.id + chatHandle} handle={chatHandle} playerId={session.user.id} /> : <p>Inicia sesión para acceder a la conversación.</p>}</>}
        {friendHandle && <><a href="#amigos" className="back"><ArrowLeft size={17} /> Amigos</a><h1>Perfil</h1>{session ? <Profile key={session.user.id + friendHandle} handle={friendHandle} /> : <p>Inicia sesión para ver este perfil.</p>}</>}
        {route === 'admin' && <><h1>Administración</h1>{session ? <Admin key={session.user.id} /> : <p>Inicia sesión con la cuenta administradora.</p>}</>}
        {route === 'cuenta' && <><h1>Mi cuenta</h1>{canAdmin && <a className="secondary hint-button" href="#admin">Panel de administración</a>}{session && player && !recovery && <Profile key={session.user.id} />}<Account session={session} recovery={recovery} finishRecovery={() => setRecovery(false)} player={player} onJoin={() => setRevision(value => value + 1)} />{session && !recovery && <SecuritySettings key={session.user.id} showAdmin={canAdmin} />}</>}
        {!duelId && !chatHandle && !friendHandle && !showCatalog && !(game && playable.has(game[0])) && !['diario', 'clasificacion', 'amigos', 'cuenta', 'salas', 'admin', 'alianzas', 'torneos'].includes(route) && <section className="panel"><h1>Página no disponible</h1><a className="primary" href="#inicio">Volver a inicio</a></section>}
        <footer><p>MarvelLeague · Proyecto de fans independiente</p><Install /></footer>
      </main>
    </div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
}
