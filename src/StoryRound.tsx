import { Verdict } from './Verdict'
import { useEffect, useRef, useState } from 'react'
import { practiceRounds, size, type SharedGame } from './content/bank'
import type { Difficulty } from './content/catalogue'
import { Art } from './art'

const historyKey = 'ml-practice-history-v1'
function recent(key=historyKey): string[] {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(ids) && ids.every(id=>typeof id==='string')) return ids.slice(-46)
  } catch { /* Storage is optional. */ }
  return []
}

export function StoryRound({ game,seed,difficulty,watched,reset }: {
  game:SharedGame; seed:string; difficulty:Difficulty; watched?:ReadonlySet<string>; reset:()=>void
}) {
  const lastKey = historyKey+':'+game
  const [rounds] = useState(()=>practiceRounds(game,seed,difficulty,recent(),watched,recent(lastKey)))
  const [answers,setAnswers] = useState<string[]>([])
  const [start] = useState(()=>Date.now())
  const [now,setNow] = useState(start)
  const locked = useRef(-1)
  const index = answers.length
  const hits = answers.filter((value,i)=>value===rounds[i].answer).length
  const timed = game==='speedrun'
  const seconds = Math.max(0,60-Math.floor((now-start)/1000))
  const done = index===rounds.length || (timed && seconds===0) || (game==='survival' && hits<index)
  const round = rounds[index]
  const last = rounds[index-1]
  const enough = rounds.length===size[game] || (watched && rounds.length>=3)
  useEffect(()=>{
    if (!enough || done || !timed) return
    const timer = window.setInterval(()=>setNow(Date.now()),250)
    return ()=>window.clearInterval(timer)
  },[timed,done,enough])
  useEffect(()=>{
    if (!enough || done || !round) return
    try {
      localStorage.setItem(lastKey,JSON.stringify(rounds.slice(0,index+1).map(q=>q.id)))
      localStorage.setItem(historyKey,JSON.stringify([...recent().filter(id=>id!==round.id),round.id].slice(-46))) } catch { /* Optional */ }
  },[round,done,enough,lastKey,rounds,index])
  if (!enough) return <section className="panel game-panel"><h2>Faltan obras vistas</h2><p>Elige más obras para reunir al menos tres preguntas compatibles.</p></section>
  function answer(value:string) {
    if (done || locked.current===index) return
    const time = Date.now()
    setNow(time)
    if (timed && time-start>=60000) return
    locked.current=index
    setAnswers([...answers,value])
  }
  return <section className="panel game-panel story">
    <div className="game-top"><p className="eyebrow">{done?'RESULTADO': 'PREGUNTA '+(index+1)+' / '+rounds.length}</p>
      <strong className="game-score">{timed && seconds+' s · '}{hits} aciertos</strong></div>
    <progress className="round-progress" aria-label="Respuestas registradas" value={index} max={rounds.length}/>
    {!done ? <>
      <h2>{round.prompt}</h2>
      <div className="choices" key={round.id}>{round.options.map((value,i)=>
        <button key={value} onClick={()=>answer(value)}><span aria-hidden="true">{'ABCD'[i]}</span>{value}</button>)}</div>
      <Verdict text={last ? (answers[index-1]===last.answer ? '¡Correcto!' : 'Incorrecto. Era: '+last.answer) : ''} turn={index} />
    </> : <>
      <h2>Partida terminada · {hits} aciertos</h2>
      <p>{index} respuestas · {Math.round((now-start)/1000)} s · Práctica sin puntos de liga</p>
      <button className="primary" onClick={reset}>Volver a jugar</button>
      <ol className="social-list review">{answers.map((value,i)=>{
        const q=rounds[i]
        return <li key={q.id}><Art title={q.answer} shape="cover" decorative /><strong>{value===q.answer?'✓':'×'} {q.prompt}</strong>
          <p>Tu elección: {value} · Solución: {q.solution}</p><small>{q.explanation}</small></li>
      })}</ol>
    </>}
  </section>
}
