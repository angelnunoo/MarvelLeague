import { useEffect, useState } from 'react'
import { difficulties, type Difficulty } from './content/catalogue'
import { dailySeed } from './content/daily'

const key = (game:string) => 'ml-guest-v1:'+game
export function readPractice(game:string) {
  try {
    const data = JSON.parse(sessionStorage.getItem(key(game)) ?? 'null')
    if (!data || typeof data.seed !== 'string' || !difficulties.includes(data.difficulty)) return
    // La partida del día anterior no se recupera.
    if (data.seed.startsWith('dia:') && data.seed !== dailySeed(game)) return
    return {
      seed:data.seed as string, difficulty:data.difficulty as Difficulty, filtered:data.filtered===true,
      ids:Array.isArray(data.ids) ? data.ids.filter((id:unknown)=>typeof id==='string') as string[] : [],
      hints:data.hints===1 || data.hints===2 ? Number(data.hints) : 0,
      scores:Array.isArray(data.scores) ? data.scores.filter((n:unknown)=>n===0 || n===140 || n===200).slice(0,5) as number[] : [],
      hint:data.hint===true
    }
  } catch { return }
}

export function savePractice(game:string, state:object|null) {
  try {
    if (state) sessionStorage.setItem(key(game),JSON.stringify(state))
    else sessionStorage.removeItem(key(game))
  } catch { /* A guest can play without storage. */ }
}

export function PersonalBest({game,difficulty,score}:{game:string; difficulty:Difficulty; score:number}) {
  const name='ml-guest-best:'+game+':'+difficulty
  const [best]=useState(()=>{
    try { return Math.max(score, Number(localStorage.getItem(name)) || 0) }
    catch { return score }
  })
  useEffect(()=>{
    try { localStorage.setItem(name,String(best)) } catch { /* Optional */ }
  },[name,best])
  return 'Récord local · '+best+' pts · '+difficulty
}
