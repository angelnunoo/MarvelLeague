import { useState } from 'react'
import { Activity, BookOpen, Brain, Clapperboard, Clock3, Crosshair, Dices, Film, Flame, Grid2X2, Heart, Image, Layers, Link2, MapPin, MessageSquareQuote, Puzzle, Rocket, Search, Shield, Skull, Smile, Star, Swords, Timer, UsersRound, type LucideIcon } from 'lucide-react'
import manifest from './content/art.json' with { type: 'json' }
import { characters } from './content/catalogue'
import { avatarSvg } from './avatars'

// Solo entran aquí imágenes con licencia documentada en SOURCES.md. Sin entrada se dibuja arte original.
export type Licensed = { src: string; author: string; license: string; source: string }
const licensed = manifest as Record<string, Licensed>
const idByName = new Map(characters.map(item => [item.name, item.id]))
/** Foto con licencia libre de un personaje (por identificador o por nombre), si existe. */
export const photoOf = (key: string): Licensed | undefined => licensed[key] ?? licensed[idByName.get(key) ?? '']
export const photoCredits = () => characters.flatMap(item => licensed[item.id] ? [{ id: item.id, name: item.name, actor: item.actor, ...licensed[item.id] }] : [])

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
  const image = shape === 'portrait' ? photoOf(id ?? title) : undefined
  const [broken, setBroken] = useState(false)
  const seed = hash(title)
  const tone = hue ?? seed % 360
  const lead = shape === 'poster' && !id ? leads.find(([pattern]) => pattern.test(title))?.[1] : undefined
  const drawing = shape === 'portrait' ? avatarSvg(id ?? idByName.get(title) ?? '') : lead ? avatarSvg(lead) : undefined
  const [width, height] = shape === 'poster' ? [200, 300] : shape === 'cover' ? [320, 180] : [200, 200]
  const x = width * (.25 + (seed % 50) / 100)
  const y = height * (.2 + ((seed >> 6) % 30) / 100)
  return <span className={'art art-' + shape} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : title} aria-hidden={decorative || undefined}>
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width={width} height={height} fill={`hsl(${tone} 46% 17%)`} />
      <circle cx={x} cy={y} r={width * .62} fill={`hsl(${(tone + 34) % 360} 62% 34%)`} opacity=".55" />
      {[.2, .32, .44].map(size => <circle key={size} cx={x} cy={y} r={width * size} fill="none" stroke={`hsl(${tone} 90% 76%)`} strokeOpacity=".22" strokeWidth="2" />)}
      <path d={`M0 ${height * (.58 + (seed % 17) / 100)} L${width} ${height * (.34 + (seed % 23) / 100)} V${height} H0 Z`} fill={`hsl(${(tone + 310) % 360} 48% 11%)`} opacity=".86" />
      {drawing && <g className="avatar" transform={shape === 'poster' ? 'translate(0 55)' : undefined} dangerouslySetInnerHTML={{ __html: drawing }} />}
    </svg>
    {shape === 'portrait' ? !drawing && <b aria-hidden="true">{initials(title)}</b> : <strong aria-hidden="true">{title}</strong>}
    {image && !broken && <img src={image.src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={width} height={height} onError={() => setBroken(true)} />}
  </span>
}
