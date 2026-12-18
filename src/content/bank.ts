import { films } from '../films.ts'
import { randomFrom, shuffle } from '../engine.ts'
import { characters, works, tierFor, type Difficulty } from './catalogue.ts'
import stories from './stories.json' with { type: 'json' }
import narrative from './quiz.json' with { type: 'json' }

export const sharedGames = ['quiz','survival','speedrun','true-false'] as const
export type SharedGame = typeof sharedGames[number]
export function shared(game: string): game is SharedGame {
  return sharedGames.some(id => game === id)
}

const releaseSource = 'https://editorial.rottentomatoes.com/guide/marvel-movies-in-order/'
const chronology = [
  ...films.map(([title,released,phase])=>({title,released,phase,source:releaseSource,kind:'film'})),
  ...works.filter(item=>item.released<'2026-01-01')
]
const release = chronology.flatMap(({title:work,released:date,phase,source,kind}) => {
  const year = Number(date.slice(0,4))
  const meta = { work, source, aliases:[] as string[], explanation:work + (kind==='film'?' llegó a los cines de EE. UU. el ':' debutó en televisión o streaming el ') + date.split('-').reverse().join('/') + (phase ? ', en la fase ' + phase : '') + '.' }
  return [
    ...(kind==='film' && phase ? [{ ...meta, id:'phase-'+work, topic:'fase', tier:0, prompt:'¿A qué fase pertenece ' + work + '?',
      answer:'Fase '+phase, distractors:[1,2,3,4,5,6].filter(n => n!==phase).map(n=>'Fase '+n) }] : []),
    { ...meta, id:'release-'+work, topic:'estreno', tier:3, prompt:kind==='film' ? '¿En qué año se estrenó ' + work + ' en EE. UU.?' : '¿En qué año debutó la serie '+work+'?',
      answer:String(year), distractors:[year-1,year+1,year+2].map(String) }
  ]
})
const cast = characters.map(c => ({
  id:'cast-'+c.id, topic:'reparto', work:c.debut, tier:c.tier, source:c.source, aliases:[] as string[],
  prompt:'¿Quién interpreta a '+c.name+' en '+c.debut+'?', answer:c.actor,
  distractors:characters.filter(other => other.actor!==c.actor && other.gender===c.gender).map(other=>other.actor),
  explanation:c.actor+' interpreta a '+c.name+' en su debut en '+c.debut+'.'
}))
// Adjacent releases in the same year require month or day precision.
const theatres = chronology.filter(w=>w.kind==='film').sort((a,b)=>a.released.localeCompare(b.released))
const pairs = theatres.flatMap((first,i)=>{
  const second=theatres[i+1]
  if (!second || first.released.slice(0,4)!==second.released.slice(0,4) || first.released===second.released) return []
  return [{
    id:'order-'+first.title, topic:'orden', tier:2, work:first.title, second:second.title,
    source:first.source, secondSource:second.source, aliases:[] as string[],
    prompt:'¿Qué estreno llegó antes a EE. UU., '+second.title+' o '+first.title+'?',
    answer:first.title, distractors:[second.title],
    explanation:first.title+' se estrenó el '+first.released.split('-').reverse().join('/')+' y '+second.title+' el '+second.released.split('-').reverse().join('/')+'.'
  }]
})
const told = narrative.flatMap(item => 'source' in item && typeof item.source === 'string' ? [{
  id:'story-q-'+item.id, topic:'historia', work:item.works[0], tier:item.tier ?? 1, source:item.source, aliases:[] as string[],
  prompt:item.prompt, answer:item.answer, distractors:item.options.filter(option => option !== item.answer), explanation:item.explanation
}] : [])
export const bank = [...stories,...told,...release,...cast,...pairs]
export const size = { quiz:10, survival:23, speedrun:23, 'true-false':15 }

export function practiceRounds(game: SharedGame, seed: string, difficulty: Difficulty, recent: string[], watched?: ReadonlySet<string>, previous: string[] = []) {
  const random = randomFrom(seed)
  const tier = tierFor(difficulty)
  const available = bank.filter(q => !watched || (watched.has(q.work) && (!('second' in q) || typeof q.second==='string' && watched.has(q.second))))
  const prior = new Set(previous)
  const weight = (q: typeof bank[number]) => {
    const age = recent.lastIndexOf(q.id)
    return (prior.has(q.id) ? 100 : 0) + (age<0 ? 0 : 20+age) + Math.max(0, Math.abs(tier-q.tier) - 1) + (q.id.startsWith('story-') ? 0 : 2)
  }
  const pool = shuffle(available,random).sort((a,b)=>weight(a)-weight(b))
  // Cada ronda reserva un hueco para el reparto, para que no salgan siempre los mismos hechos.
  const actor = pool.findIndex(q => q.topic === 'reparto' && !recent.includes(q.id) && !prior.has(q.id))
  if (actor > 0) pool.unshift(...pool.splice(actor, 1))
  const selected: typeof pool = []
  const used = new Set<string>()
  const topics = new Map<string,number>()
  // Prefer one work per round set, then allow a second distinct fact.
  for (const pass of [0,1,2,3]) for (const q of pool) {
    if (pass<2 && (recent.includes(q.id) || prior.has(q.id))) continue
    if (selected.length >= size[game]) break
    if (used.has(q.answer) || selected.filter(prev=>prev.work===q.work).length >= 1 + pass%2) continue
    if ((topics.get(q.topic) ?? 0)>= (pass%2 ? 8 : 4)) continue
    selected.push(q)
    used.add(q.answer)
    topics.set(q.topic,(topics.get(q.topic) ?? 0)+1)
  }
  return shuffle(selected, random).map(q=>{
    const others = shuffle(q.distractors,random).slice(0,3)
    const prompt = 'second' in q && random()<0.5 ? '¿Qué estreno llegó antes a EE. UU., '+q.work+' o '+q.second+'?' : q.prompt
    const claim = random()<0.5 ? q.answer : others[0]
    const binary = game==='true-false'
    return { ...q, solution:q.answer, prompt:binary ? prompt+' Alguien responde «'+claim+'». ¿Es verdadero o falso?' : prompt,
      options:binary ? ['Verdadero','Falso'] : shuffle([q.answer,...others],random),
      answer:binary ? (claim===q.answer?'Verdadero':'Falso') : q.answer }
  })
}
