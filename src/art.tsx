import { useState } from 'react'
import { Activity, BookOpen, Brain, Clapperboard, Clock3, Crosshair, Dices, Film, Flame, Grid2X2, Heart, Image, Layers, Link2, MapPin, MessageSquareQuote, Puzzle, Rocket, Search, Shield, Skull, Smile, Star, Swords, Timer, UsersRound, type LucideIcon } from 'lucide-react'
import { characters } from './content/catalogue'
import { avatarSvg } from './avatars'
import { posterOf } from './content/posters'

const idByName = new Map(characters.map(item => [item.name, item.id]))
const known = new Set<string>(characters.map(item => item.id))
/** Foto de un personaje (por identificador o por nombre). Todas miden 400×400; ver SOURCES.md. */
export const photoOf = (key: string): string | undefined => {
  const id = known.has(key) ? key : idByName.get(key)
  return id && `/personajes/${id}.webp`
}

const look: Record<string, [LucideIcon, number]> = {
  guesser: [Crosshair, 352], grid: [Grid2X2, 210], frames: [Image, 265], connections: [Layers, 165], timeline: [Clock3, 38],
  impostor: [Search, 325], quotes: [MessageSquareQuote, 190], quiz: [BookOpen, 26], 'higher-lower': [Activity, 120], wordle: [Puzzle, 95],
  cast: [UsersRound, 285], survival: [Flame, 14], speedrun: [Timer, 52], 'missing-hero': [Shield, 228], 'movie-link': [Link2, 250],
  endgame: [Swords, 340], 'who-am-i': [Brain, 275], 'true-false': [Star, 145], 'last-standing': [Skull, 4], 'boss-battle': [Rocket, 300],
  draft: [Dices, 180], locations: [MapPin, 135], memory: [Heart, 315], 'post-credits': [Clapperboard, 240], emoji: [Smile, 46],
}
export const gameLook = (game: string): [LucideIcon, number] => look[game] ?? [Film, 350]

const hash = (value: string) => [...value].reduce((total, char) => (total * 31 + char.codePointAt(0)!) >>> 0, 7)
const initials = (value: string) => value.split(/[\s-]+/).filter(word => word.length > 2 || /^\p{Lu}/u.test(word)).slice(0, 2).map(word => word[0]).join('').toUpperCase()

// Protagonista que se dibuja en la portada de cada película o serie.
const leads: [RegExp, string][] = [
  [/iron man/i, 'iron-man'], [/hulk/i, 'hulk'], [/captain america/i, 'captain-america'], [/thor/i, 'thor'], [/black widow/i, 'black-widow'],
  [/black panther|wakanda/i, 'black-panther'], [/ant-man/i, 'ant-man'], [/captain marvel|the marvels/i, 'captain-marvel'], [/doctor strange/i, 'doctor-strange'],
  [/guardians|groot/i, 'star-lord'], [/spider-man/i, 'spider-man'], [/avengers/i, 'captain-america'], [/shang-chi/i, 'shang-chi'], [/eternals/i, 'sersi'],
  [/wandavision|vision|zombies|what if|agatha/i, 'vision'], [/falcon/i, 'falcon'], [/loki/i, 'loki'], [/hawkeye|echo/i, 'hawkeye'], [/moon knight/i, 'moon-knight'],
  [/ms\. marvel/i, 'ms-marvel'], [/ironheart/i, 'ironheart'], [/s\.h\.i\.e\.l\.d|secret invasion/i, 'phil-coulson'], [/agent carter/i, 'peggy-carter'],
  [/thunderbolts/i, 'yelena'], [/deadpool/i, 'winter-soldier'],
]
export function Art({ id, title, shape = 'poster', hue, decorative = false }: {
  id?: string; title: string; shape?: 'poster' | 'cover' | 'portrait'; hue?: number; decorative?: boolean
}) {
  const [broken, setBroken] = useState('')
  const seed = hash(title)
  const tone = hue ?? seed % 360
  const lead = shape === 'poster' && !id ? leads.find(([pattern]) => pattern.test(title))?.[1] : undefined
  const drawing = shape === 'portrait' ? avatarSvg(id ?? idByName.get(title) ?? '') : lead ? avatarSvg(lead) : undefined
  // El retrato usa la foto del personaje; la portada, la de su protagonista. El dibujo queda de reserva.
  const poster = shape === 'poster' && !id ? posterOf(title) : undefined
  const image = shape === 'portrait' ? photoOf(id ?? title) : poster ?? (lead ? photoOf(lead) : undefined)
  const [width, height] = shape === 'poster' ? [200, 300] : shape === 'cover' ? [320, 180] : [200, 200]
  const x = width * (.25 + (seed % 50) / 100)
  const y = height * (.2 + ((seed >> 6) % 30) / 100)
  return <span className={'art art-' + shape + (poster && broken !== poster ? ' has-poster' : '')} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : title} aria-hidden={decorative || undefined}>
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width={width} height={height} fill={`hsl(${tone} 46% 17%)`} />
      <circle cx={x} cy={y} r={width * .62} fill={`hsl(${(tone + 34) % 360} 62% 34%)`} opacity=".55" />
      {[.2, .32, .44].map(size => <circle key={size} cx={x} cy={y} r={width * size} fill="none" stroke={`hsl(${tone} 90% 76%)`} strokeOpacity=".22" strokeWidth="2" />)}
      <path d={`M0 ${height * (.58 + (seed % 17) / 100)} L${width} ${height * (.34 + (seed % 23) / 100)} V${height} H0 Z`} fill={`hsl(${(tone + 310) % 360} 48% 11%)`} opacity=".86" />
      {drawing && <g className="avatar" transform={shape === 'poster' ? 'translate(0 55)' : undefined} dangerouslySetInnerHTML={{ __html: drawing }} />}
    </svg>
    {shape === 'portrait' ? !drawing && <b aria-hidden="true">{initials(title)}</b> : <strong aria-hidden="true">{title}</strong>}
    {image && broken !== image && <img src={image} alt="" loading="lazy" decoding="async" width={400} height={poster ? 600 : 400} onError={() => setBroken(image)} />}
  </span>
}
