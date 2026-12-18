// Añade fichas a characters.json solo si el artículo de Wikipedia de la obra de debut menciona al intérprete y al personaje.
// Uso repetible: las fichas existentes (mismo id) no se tocan.
import { readFileSync, writeFileSync } from 'node:fs'

const V = 'Vengadores', G = 'Guardianes de la Galaxia', S = 'S.H.I.E.L.D.'
const IM = 'Iron Man', IM2 = 'Iron Man 2', IM3 = 'Iron Man 3', AV = 'The Avengers', AOU = 'Avengers: Age of Ultron', CW = 'Captain America: Civil War',
  IW = 'Avengers: Infinity War', EG = 'Avengers: Endgame', TFA = 'Captain America: The First Avenger', WS = 'Captain America: The Winter Soldier',
  TH = 'Thor', TDW = 'Thor: The Dark World', RAG = 'Thor: Ragnarok', LT = 'Thor: Love and Thunder', GG = 'Guardians of the Galaxy', GG2 = 'Guardians of the Galaxy Vol. 2',
  GG3 = 'Guardians of the Galaxy Vol. 3', AM = 'Ant-Man', AMW = 'Ant-Man and the Wasp', DS = 'Doctor Strange', MOM = 'Doctor Strange in the Multiverse of Madness',
  BP = 'Black Panther', WF = 'Black Panther: Wakanda Forever', HC = 'Spider-Man: Homecoming', FFH = 'Spider-Man: Far From Home', NWH = 'Spider-Man: No Way Home',
  CM = 'Captain Marvel', BW = 'Black Widow', SC = 'Shang-Chi and the Legend of the Ten Rings', ET = 'Eternals', TB = 'Thunderbolts*'

// id, nombre, alias, intérprete, especie, género (m/f), papel (h/v/a), debut, equipos, habilidades, otras apariciones, nivel
const rows = [
 ['war-machine','War Machine','James Rhodes','Terrence Howard','Humano','m','h',IM,[V],['Armadura','Vuelo'],[IM2,AOU,CW],1],
 ['pepper-potts','Pepper Potts','Virginia Potts','Gwyneth Paltrow','Humano','f','h',IM,[],['Estrategia'],[IM2,IM3,AV,EG],1],
 ['obadiah-stane','Iron Monger','Obadiah Stane','Jeff Bridges','Humano','m','v',IM,[],['Armadura','Estrategia'],[],2],
 ['phil-coulson','Phil Coulson','Agente Coulson','Clark Gregg','Humano','m','h',IM,[S],['Espionaje'],[IM2,TH,AV,CM],2],
 ['whiplash','Whiplash','Ivan Vanko','Mickey Rourke','Humano','m','v',IM2,[],['Ingeniería','Combate'],[],3],
 ['red-skull','Red Skull','Johann Schmidt','Hugo Weaving','Humano','m','v',TFA,['HYDRA'],['Fuerza sobrehumana','Estrategia'],[],2],
 ['winter-soldier','Winter Soldier','Bucky Barnes','Sebastian Stan','Humano','m','a',TFA,[],['Combate','Puntería'],[WS,CW,IW,EG,TB],1],
 ['peggy-carter','Peggy Carter','Agente Carter','Hayley Atwell','Humano','f','h',TFA,[S],['Espionaje','Combate'],[WS,AOU,AM],2],
 ['odin','Odin','Odín','Anthony Hopkins','Asgardiano','m','h',TH,[],['Magia','Combate'],[TDW,RAG],2],
 ['heimdall','Heimdall','Guardián del Bifröst','Idris Elba','Asgardiano','m','h',TH,[],['Visión cósmica','Combate'],[TDW,AOU,RAG,IW],2],
 ['aldrich-killian','Aldrich Killian','Mandarín de Extremis','Guy Pearce','Humano','m','v',IM3,[],['Regeneración','Estrategia'],[],3],
 ['malekith','Malekith','Malekith el Maldito','Christopher Eccleston','Elfo oscuro','m','v',TDW,[],['Combate'],[],3],
 ['falcon','Falcon','Sam Wilson','Anthony Mackie','Humano','m','h',WS,[V],['Vuelo','Combate'],[AOU,AM,CW,IW,EG,'Captain America: Brave New World'],1],
 ['sharon-carter','Sharon Carter','Agente 13','Emily VanCamp','Humano','f','a',WS,[S],['Espionaje','Combate'],[CW],3],
 ['nebula','Nebula','Nébula','Karen Gillan','Luphomoide','f','a',GG,[G],['Combate','Implantes cibernéticos'],[GG2,IW,EG,LT,GG3],1],
 ['ronan','Ronan','Ronan el Acusador','Lee Pace','Kree','m','v',GG,[],['Fuerza sobrehumana','Combate'],[CM],2],
 ['yondu','Yondu','Yondu Udonta','Michael Rooker','Centauriano','m','a',GG,[],['Flecha controlada','Pilotaje'],[GG2],2],
 ['ultron','Ultron','Ultrón','James Spader','Inteligencia artificial','m','v',AOU,[],['Vuelo','Fuerza sobrehumana'],[],1],
 ['vision','Vision','Visión','Paul Bettany','Sintezoide','m','h',AOU,[V],['Vuelo','Densidad variable'],[CW,IW],1],
 ['ant-man','Ant-Man','Scott Lang','Paul Rudd','Humano','m','h',AM,[V],['Cambio de tamaño','Combate'],[CW,AMW,EG,'Ant-Man and the Wasp: Quantumania'],0],
 ['hank-pym','Hank Pym','Henry Pym','Michael Douglas','Humano','m','h',AM,[],['Cambio de tamaño','Ingeniería'],[AMW,EG,'Ant-Man and the Wasp: Quantumania'],2],
 ['wasp','Wasp','Hope van Dyne','Evangeline Lilly','Humano','f','h',AM,[],['Cambio de tamaño','Vuelo'],[AMW,EG,'Ant-Man and the Wasp: Quantumania'],2],
 ['yellowjacket','Yellowjacket','Darren Cross','Corey Stoll','Humano','m','v',AM,[],['Cambio de tamaño'],[],3],
 ['zemo','Baron Zemo','Helmut Zemo','Daniel Brühl','Humano','m','v',CW,[],['Estrategia','Espionaje'],[],2],
 ['wong','Wong','Hechicero Supremo Wong','Benedict Wong','Humano','m','h',DS,[],['Magia','Portales'],[IW,EG,SC,MOM],2],
 ['ancient-one','Ancient One','Anciano','Tilda Swinton','Humano','f','h',DS,[],['Magia','Portales'],[EG],3],
 ['mordo','Mordo','Karl Mordo','Chiwetel Ejiofor','Humano','m','a',DS,[],['Magia','Combate'],[],3],
 ['kaecilius','Kaecilius','Caecilius','Mads Mikkelsen','Humano','m','v',DS,[],['Magia','Portales'],[],3],
 ['mantis','Mantis','Mantis de Ego','Pom Klementieff','Extraterrestre','f','h',GG2,[G],['Empatía'],[IW,EG,LT,GG3],1],
 ['ego','Ego','Ego el Planeta Viviente','Kurt Russell','Celestial','m','v',GG2,[],['Energía'],[],2],
 ['vulture','Vulture','Adrian Toomes','Michael Keaton','Humano','m','v',HC,[],['Vuelo','Ingeniería'],[],2],
 ['mj','MJ','Michelle Jones','Zendaya','Humano','f','h',HC,[],['Deducción'],[FFH,NWH],1],
 ['ned-leeds','Ned Leeds','Ned','Jacob Batalon','Humano','m','h',HC,[],['Informática'],[IW,EG,FFH,NWH],2],
 ['hela','Hela','Diosa de la Muerte','Cate Blanchett','Asgardiano','f','v',RAG,[],['Magia','Combate'],[],1],
 ['valkyrie','Valkyrie','Valquiria','Tessa Thompson','Asgardiano','f','h',RAG,[],['Combate','Fuerza sobrehumana'],[EG,LT,'The Marvels'],2],
 ['korg','Korg','Korg de Ria','Taika Waititi','Kronan','m','h',RAG,[],['Fuerza sobrehumana'],[EG,LT],2],
 ['grandmaster','Grandmaster','Gran Maestro','Jeff Goldblum','Extraterrestre','m','v',RAG,[],['Estrategia'],[],3],
 ['shuri','Shuri','Princesa Shuri','Letitia Wright','Humano','f','h',BP,[],['Ingeniería','Combate'],[IW,EG,WF],1],
 ['okoye','Okoye','General Okoye','Danai Gurira','Humano','f','h',BP,['Dora Milaje'],['Combate','Estrategia'],[IW,EG,WF],2],
 ['nakia','Nakia','Nakia de Wakanda','Lupita Nyong','Humano','f','h',BP,[],['Espionaje','Combate'],[WF],3],
 ['killmonger','Killmonger','Erik Stevens','Michael B. Jordan','Humano','m','v',BP,[],['Combate','Estrategia'],[WF],1],
 ['mbaku','M\'Baku','Líder jabari','Winston Duke','Humano','m','h',BP,[],['Fuerza sobrehumana','Combate'],[IW,EG,WF],3],
 ['ulysses-klaue','Ulysses Klaue','Klaw','Andy Serkis','Humano','m','v',AOU,[],['Puntería'],[BP],3],
 ['ghost','Ghost','Ava Starr','Hannah John-Kamen','Humano','f','a',AMW,[],['Intangibilidad','Combate'],[TB],3],
 ['yon-rogg','Yon-Rogg','Comandante Yon-Rogg','Jude Law','Kree','m','v',CM,[],['Combate'],[],3],
 ['mysterio','Mysterio','Quentin Beck','Jake Gyllenhaal','Humano','m','v',FFH,[],['Ilusión','Ingeniería'],[NWH],2],
 ['yelena','Yelena Belova','Yelena','Florence Pugh','Humano','f','a',BW,[],['Combate','Espionaje'],[TB],1],
 ['red-guardian','Red Guardian','Alexei Shostakov','David Harbour','Humano','m','a',BW,[],['Fuerza sobrehumana','Combate'],[TB],2],
 ['taskmaster','Taskmaster','Antonia Dreykov','Olga Kurylenko','Humano','f','a',BW,[],['Combate','Imitación'],[TB],3],
 ['shang-chi','Shang-Chi','Shaun','Simu Liu','Humano','m','h',SC,[],['Artes marciales','Combate'],[],1],
 ['katy','Katy','Katy Chen','Awkwafina','Humano','f','h',SC,[],['Pilotaje','Tiro con arco'],[],3],
 ['wenwu','Wenwu','Xu Wenwu','Tony Leung','Humano','m','v',SC,['Diez Anillos'],['Artes marciales','Energía'],[],2],
 ['sersi','Sersi','Sersi Eterna','Gemma Chan','Eterno','f','h',ET,['Eternos'],['Transmutación'],[],2],
 ['ikaris','Ikaris','Ícaro','Richard Madden','Eterno','m','a',ET,['Eternos'],['Vuelo','Energía'],[],3],
 ['thena','Thena','Thena Eterna','Angelina Jolie','Eterno','f','h',ET,['Eternos'],['Combate','Energía'],[],3],
 ['namor','Namor','K\'uk\'ulkan','Tenoch Huerta','Talocanil','m','a',WF,[],['Vuelo','Fuerza sobrehumana'],[],2],
 ['ironheart','Ironheart','Riri Williams','Dominique Thorne','Humano','f','h',WF,[],['Armadura','Ingeniería'],[],2],
 ['america-chavez','America Chavez','Miss America','Xochitl Gomez','Humano','f','h',MOM,[],['Portales','Fuerza sobrehumana'],[],2],
 ['gorr','Gorr','Gorr el Carnicero de Dioses','Christian Bale','Extraterrestre','m','v',LT,[],['Combate','Sombras'],[],3],
 ['adam-warlock','Adam Warlock','Adam','Will Poulter','Soberano','m','a',GG3,[G],['Vuelo','Energía'],[],3],
 ['high-evolutionary','High Evolutionary','Alto Evolucionador','Chukwudi Iwuji','Humano modificado','m','v',GG3,[],['Ingeniería'],[],3],
]

const films = new Map([...readFileSync('src/films.ts', 'utf8').matchAll(/\['([^']+)', '(\d{4})-\d\d-\d\d', (\d)\]/g)].map(m => [m[1], { year: +m[2], phase: +m[3] }]))
for (const w of JSON.parse(readFileSync('src/content/works.json', 'utf8'))) if (w.kind === 'film') films.set(w.title, { year: +w.released.slice(0, 4), phase: w.phase })

const article = {
  [IM]: 'Iron Man (2008 film)', [TH]: 'Thor (film)', [GG]: 'Guardians of the Galaxy (film)', [AM]: 'Ant-Man (film)', [DS]: 'Doctor Strange (2016 film)',
  [BP]: 'Black Panther (film)', [CM]: 'Captain Marvel (film)', [BW]: 'Black Widow (2021 film)', [ET]: 'Eternals (film)', [AMW]: 'Ant-Man and the Wasp',
}
const pages = new Map()
async function text(title) {
  if (!pages.has(title)) {
    const page = (article[title] ?? title).replaceAll(' ', '_')
    const url = 'https://en.wikipedia.org/wiki/' + encodeURIComponent(page)
    const response = await fetch('https://en.wikipedia.org/w/index.php?action=raw&title=' + encodeURIComponent(page), { headers: { 'user-agent': 'content-check/1.0' } })
    pages.set(title, { url, body: response.ok ? await response.text() : '' })
    await new Promise(done => setTimeout(done, 300))
  }
  return pages.get(title)
}
const list = JSON.parse(readFileSync('src/content/characters.json', 'utf8'))
const rejected = []
for (const [id, name, alias, actor, species, g, r, debut, teams, skills, works, tier] of rows) {
  if (list.some(c => c.id === id)) continue
  const release = films.get(debut), page = await text(debut)
  const mentions = value => page.body.toLowerCase().includes(value.toLowerCase())
  if (!release || !mentions(actor) || !(mentions(name) || mentions(alias) || mentions(name.split(' ').at(-1)))) { rejected.push(id + ' (' + debut + ')'); continue }
  list.push({ id, name, alias, actor: actor === 'Lupita Nyong' ? 'Lupita Nyong\'o' : actor, species, gender: g === 'm' ? 'Masculino' : 'Femenino',
    role: { h: 'Héroe', v: 'Villano', a: 'Antihéroe' }[r], debut, year: release.year, phase: release.phase, teams, skills, works: [debut, ...works], tier, source: page.url })
}
writeFileSync('src/content/characters.json', JSON.stringify(list, null, 2) + '\n')
console.log('Fichas:', list.length, 'Rechazadas:', rejected.join(', ') || 'ninguna')
