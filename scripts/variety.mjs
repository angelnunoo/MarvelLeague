import { bank,practiceRounds,sharedGames,size } from '../src/content/bank.ts'
import { difficulties } from '../src/content/catalogue.ts'
import { strict as assert } from 'node:assert'
import {writeFileSync} from 'node:fs'

for(const key of ['id','prompt']) assert.equal(new Set(bank.map(q=>q[key])).size,bank.length)
for(const q of bank) {
  assert.ok(q.source && q.work && q.explanation)
  assert.ok(q.distractors.length>=(q.topic==='orden'?1:2))
  assert.equal(new Set([...q.distractors,q.answer]).size,q.distractors.length+1)
}
const lines=['# Simulación local de prácticas','',
  'Antes, Quiz, Survival y Speedrun seleccionaban entre 23 relaciones de película y fase. Verdadero o falso expresaba esas mismas 23 relaciones en positivo o negativo. No había niveles diferenciados. Ahora hay '+bank.length+' hechos compartidos con prioridad por nivel. Cambiar la formulación no aumenta el recuento.','',
  '| Nivel editorial | Narrativa | Reparto | Fases | Estrenos | Orden |',
  '|---|---:|---:|---:|---:|---:|',
  ...difficulties.map((level,i)=>'| '+[level,...['story','cast','phase','release','order'].map(t=>bank.filter(q=>q.id.startsWith(t+'-') && q.tier===i).length)].join(' | ')+' |'),'',

  '365 días por dificultad. Se juega una partida completa de cada modo, siempre en el orden de la tabla. Recientes cuenta preguntas vistas en las últimas 46 fichas distintas al empezar una partida. Ayer compara el mismo modo con el día anterior. Los modos comparten el banco. Un hecho en dos formatos cuenta una sola vez.','',
  '| Modo | Nivel | Hechos distintos | Narrativa | Reparto | Fases | Estrenos | Orden | Recientes | Ayer | Rondas | Incompletas |',
  '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
let failures=0
for(const level of difficulties) {
  let recent=[]
  const stats=sharedGames.map(()=>({seen:new Set(),yesterday:[],matches:0,repeats:0,count:0,failed:0}))
  for(let day=0;day<365;day++) for(const [i,game] of sharedGames.entries()) {
    const s=stats[i]
    const rounds=practiceRounds(game,day+':'+game,level,recent,undefined,s.yesterday)
    if(rounds.length!==size[game]) {s.failed++; failures++}
    for(const q of rounds) assert.ok(rounds.filter(x=>x.work===q.work).length<=2)
    assert.equal(new Set(rounds.map(q=>q.solution)).size,rounds.length)
    for(const q of rounds) {
      assert.equal(q.options.filter(x=>x===q.answer).length,1)
      s.seen.add(q.id)
      s.matches+=Number(s.yesterday.includes(q.id))
      s.repeats+=Number(recent.includes(q.id))
      s.count++
    }
    s.yesterday=rounds.map(q=>q.id)
    recent=[...recent.filter(id=>!s.yesterday.includes(id)),...s.yesterday].slice(-46)
  }
  for(const [i,s] of stats.entries()){
    const types=['story','cast','phase','release','order'].map(t=>[...s.seen].filter(id=>id.startsWith(t+'-')).length)
    lines.push('| '+[sharedGames[i],level,s.seen.size,...types,s.repeats,s.matches,s.count,s.failed].join(' | ')+' |')
  }
}
writeFileSync('VARIETY.md',lines.join('\n')+'\n')
console.log('Incompletas',failures)
assert.equal(failures,0)
