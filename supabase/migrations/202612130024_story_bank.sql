begin;

-- Editorial metadata stays private. Only the three fields used by the
-- existing snapshot generator are projected into the playable pool.
create table if not exists marvelleague.story_bank (
  id text primary key,
  item jsonb not null,

  check (id = item->>'id' and item ?& array['work','topic','source','tier','answer','prompt','distractors','aliases','explanation']
    and jsonb_typeof(item->'distractors')='array'
    and (item->>'tier')::integer between 0 and 3)
);
create unique index if not exists story_prompt on marvelleague.story_bank ((item->>'prompt'));
alter table marvelleague.story_bank enable row level security;
revoke all on marvelleague.story_bank from public, anon, authenticated;

insert into marvelleague.story_bank(id,item)
select entry->>'id', entry from jsonb_array_elements($stories$
[
  {
    "id": "story-1",
    "work": "Hawkeye",
    "topic": "navidad",
    "tier": 0,
    "prompt": "¿Qué quiere hacer Clint antes de que llegue Navidad?",
    "answer": "Volver con su familia",
    "aliases": [],
    "distractors": [
      "Abrir una academia",
      "Mudarse a Europa",
      "Ganar un torneo"
    ],
    "explanation": "Su objetivo familiar da a la investigación un plazo muy concreto.",
    "source": "https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/"
  },
  {
    "id": "story-2",
    "work": "Hawkeye",
    "topic": "alianza",
    "tier": 1,
    "prompt": "¿Qué arquera se une a Clint para investigar una conspiración?",
    "answer": "Kate Bishop",
    "aliases": [],
    "distractors": [
      "Eleanor Bishop",
      "Laura Barton",
      "Maya Lopez"
    ],
    "explanation": "Kate admira a Clint y acaba investigando junto a él.",
    "source": "https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/"
  },
  {
    "id": "story-3",
    "work": "Hawkeye",
    "topic": "decisión",
    "tier": 3,
    "prompt": "¿Por qué compra Kate adornos navideños baratos?",
    "answer": "Su madre bloquea sus tarjetas",
    "aliases": [],
    "distractors": [
      "Clint le exige ahorrar",
      "Pierde la cartera en el metro",
      "Está trabajando de incógnito"
    ],
    "explanation": "Eleanor le corta el acceso al crédito y Kate improvisa una celebración económica.",
    "source": "https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/"
  },
  {
    "id": "story-4",
    "work": "WandaVision",
    "topic": "identidad",
    "tier": 0,
    "prompt": "¿Quién comparte con Wanda una vida aparentemente ideal en las afueras?",
    "answer": "Visión",
    "aliases": [
      "Vision"
    ],
    "distractors": [
      "Pietro",
      "Clint",
      "Stephen"
    ],
    "explanation": "La pareja empieza a sospechar que su entorno oculta algo.",
    "source": "https://thewaltdisneycompany.com/news/disney-reveals-a-first-look-at-marvel-studios-upcoming-series/"
  },
  {
    "id": "story-5",
    "work": "WandaVision",
    "topic": "formato",
    "tier": 1,
    "prompt": "¿Qué género clásico de televisión imita la vida doméstica de la pareja?",
    "answer": "Comedia de situación",
    "aliases": [],
    "distractors": [
      "Concurso musical",
      "Documental de viajes",
      "Drama judicial"
    ],
    "explanation": "El formato de comedia familiar contrasta con las anomalías que perciben.",
    "source": "https://thewaltdisneycompany.com/news/disney-reveals-a-first-look-at-marvel-studios-upcoming-series/"
  },
  {
    "id": "story-6",
    "work": "Moon Knight",
    "topic": "oficio",
    "tier": 2,
    "prompt": "¿Dónde trabaja Steven Grant cuando empieza a sufrir lagunas de memoria?",
    "answer": "Una tienda de regalos",
    "aliases": [],
    "distractors": [
      "Un aeropuerto",
      "Una clínica",
      "Una biblioteca universitaria"
    ],
    "explanation": "Su empleo cotidiano contrasta con los recuerdos de otra vida.",
    "source": "https://thewaltdisneycompany.com/news/every-amazing-disney-reveal-in-the-big-game/"
  },
  {
    "id": "story-7",
    "work": "Moon Knight",
    "topic": "memoria",
    "tier": 1,
    "prompt": "¿Qué le hace sospechar a Steven que hay otra vida conectada con la suya?",
    "answer": "Recuerdos y lapsos inexplicables",
    "aliases": [],
    "distractors": [
      "Una herencia inesperada",
      "Una noticia de televisión",
      "Un examen médico rutinario"
    ],
    "explanation": "Las pérdidas de tiempo se mezclan con recuerdos ajenos.",
    "source": "https://thewaltdisneycompany.com/news/every-amazing-disney-reveal-in-the-big-game/"
  },
  {
    "id": "story-8",
    "work": "Ms. Marvel",
    "topic": "ciudad",
    "tier": 2,
    "prompt": "¿En qué ciudad vive Kamala Khan al comenzar su historia?",
    "answer": "Jersey City",
    "aliases": [],
    "distractors": [
      "Boston",
      "Seattle",
      "Chicago"
    ],
    "explanation": "La historia de la adolescente parte de su vida en Nueva Jersey.",
    "source": "https://thewaltdisneycompany.com/news/disney-debuts-first-looks-exclusive-footage-and-new-trailers-in-celebration-of-disney-day/"
  },
  {
    "id": "story-9",
    "work": "Ms. Marvel",
    "topic": "edad",
    "tier": 3,
    "prompt": "¿Cuántos años tiene Kamala cuando la serie presenta su vida escolar?",
    "answer": "16",
    "aliases": [],
    "distractors": [
      "13",
      "15",
      "18"
    ],
    "explanation": "La presentación de Disney sitúa a Kamala en los dieciséis años.",
    "source": "https://thewaltdisneycompany.com/news/disney-debuts-first-looks-exclusive-footage-and-new-trailers-in-celebration-of-disney-day/"
  },
  {
    "id": "story-10",
    "work": "Black Panther",
    "topic": "sucesión",
    "tier": 0,
    "prompt": "¿Qué hecho lleva a T’Challa a volver a casa para asumir el trono?",
    "answer": "La muerte de su padre",
    "aliases": [],
    "distractors": [
      "Un referéndum",
      "La renuncia de su hermana",
      "La invasión de otro reino"
    ],
    "explanation": "La pérdida del rey abre la sucesión en Wakanda.",
    "source": "https://movies.disney.com/black-panther"
  },
  {
    "id": "story-11",
    "work": "Thor: Ragnarok",
    "topic": "rival",
    "tier": 0,
    "prompt": "¿Qué compañero de los Vengadores debe enfrentar Thor en la arena?",
    "answer": "Hulk",
    "aliases": [],
    "distractors": [
      "Iron Man",
      "Ojo de Halcón",
      "Capitán América"
    ],
    "explanation": "Los dos aliados se ven obligados a competir como gladiadores.",
    "source": "https://movies.disney.com/thor-ragnarok"
  },
  {
    "id": "story-12",
    "work": "Thor: Ragnarok",
    "topic": "amenaza",
    "tier": 1,
    "prompt": "¿Quién amenaza con destruir Asgard mientras Thor intenta regresar?",
    "answer": "Hela",
    "aliases": [],
    "distractors": [
      "Valquiria",
      "Sif",
      "Jane Foster"
    ],
    "explanation": "Thor necesita salir de su cautiverio para intentar detener a Hela.",
    "source": "https://movies.disney.com/thor-ragnarok"
  },
  {
    "id": "story-13",
    "work": "Ant-Man",
    "topic": "mentor",
    "tier": 2,
    "prompt": "¿A quién ayuda Scott Lang a proteger el secreto del traje?",
    "answer": "Hank Pym",
    "aliases": [],
    "distractors": [
      "Howard Stark",
      "Darren Cross",
      "Sam Wilson"
    ],
    "explanation": "El científico se convierte en mentor del ladrón.",
    "source": "https://movies.disney.com/ant-man"
  },
  {
    "id": "story-14",
    "work": "Ant-Man",
    "topic": "oficio",
    "tier": 1,
    "prompt": "¿Qué experiencia previa aporta Scott a la misión de Pym?",
    "answer": "Robo profesional",
    "aliases": [],
    "distractors": [
      "Medicina de urgencias",
      "Pilotaje militar",
      "Diplomacia"
    ],
    "explanation": "Scott era un ladrón experto antes de asumir su papel de héroe.",
    "source": "https://movies.disney.com/ant-man"
  },
  {
    "id": "story-15",
    "work": "Captain America: Civil War",
    "topic": "consecuencia",
    "tier": 1,
    "prompt": "¿Qué provoca que aumente la presión política para controlar a los Vengadores?",
    "answer": "Daños colaterales en una operación",
    "aliases": [],
    "distractors": [
      "Una elección interna",
      "Una falta de financiación",
      "La venta de su sede"
    ],
    "explanation": "Las consecuencias de la intervención abren el debate sobre la responsabilidad del equipo.",
    "source": "https://movies.disney.com/captain-america-civil-war"
  },
  {
    "id": "story-16",
    "work": "Captain America: Civil War",
    "topic": "conflicto",
    "tier": 0,
    "prompt": "¿Qué dos héroes encabezan la división de los Vengadores?",
    "answer": "Capitán América e Iron Man",
    "aliases": [],
    "distractors": [
      "Thor y Hulk",
      "Hawkeye y Falcon",
      "Visión y Ant-Man"
    ],
    "explanation": "El desacuerdo sobre el control del equipo acaba enfrentando a Steve y Tony.",
    "source": "https://movies.disney.com/captain-america-civil-war"
  },
  {
    "id": "story-17",
    "work": "Captain America: The Winter Soldier",
    "topic": "alianza",
    "tier": 2,
    "prompt": "¿Con quién se asocia Steve para investigar la amenaza en Washington, entre estas opciones?",
    "answer": "Natasha Romanoff",
    "aliases": [],
    "distractors": [
      "Pepper Potts",
      "Jane Foster",
      "Darcy Lewis"
    ],
    "explanation": "Steve y la Viuda Negra afrontan juntos una amenaza oculta.",
    "source": "https://movies.disney.com/captain-america-the-winter-soldier"
  },
  {
    "id": "story-18",
    "work": "Captain America: The Winter Soldier",
    "topic": "ciudad",
    "tier": 3,
    "prompt": "¿En qué ciudad estadounidense se desarrolla la investigación de Steve y Natasha contra una amenaza oculta?",
    "answer": "Washington D. C.",
    "aliases": [],
    "distractors": [
      "Miami",
      "Los Ángeles",
      "Boston"
    ],
    "explanation": "La capital estadounidense es el centro de la conspiración.",
    "source": "https://movies.disney.com/captain-america-the-winter-soldier"
  },
  {
    "id": "story-19",
    "work": "Guardians of the Galaxy",
    "topic": "persecución",
    "tier": 1,
    "prompt": "¿Qué roba Peter Quill para acabar perseguido por cazarrecompensas?",
    "answer": "Un orbe",
    "aliases": [],
    "distractors": [
      "Una corona",
      "Un mapa de la Tierra",
      "Un casco de combate"
    ],
    "explanation": "El objeto robado también es codiciado por Ronan.",
    "source": "https://movies.disney.com/marvels-guardians-of-the-galaxy"
  },
  {
    "id": "story-20",
    "work": "Guardians of the Galaxy",
    "topic": "rival",
    "tier": 2,
    "prompt": "¿Qué enemigo busca el orbe robado por Quill para sus propios planes?",
    "answer": "Ronan",
    "aliases": [],
    "distractors": [
      "Zemo",
      "Vanko",
      "Kaecilius"
    ],
    "explanation": "Ronan persigue el mismo objeto que desencadena la huida de Quill.",
    "source": "https://movies.disney.com/marvels-guardians-of-the-galaxy"
  },
  {
    "id": "story-21",
    "work": "Doctor Strange",
    "topic": "motivación",
    "tier": 0,
    "prompt": "¿Por qué empieza Stephen el viaje que lo lleva a descubrir la magia?",
    "answer": "Busca una cura",
    "aliases": [],
    "distractors": [
      "Busca a su hermano",
      "Quiere comprar una reliquia",
      "Sigue a un paciente"
    ],
    "explanation": "La búsqueda de una solución médica le abre el camino al aprendizaje místico.",
    "source": "https://movies.disney.com/doctor-strange"
  },
  {
    "id": "story-22",
    "work": "Doctor Strange",
    "topic": "lugar",
    "tier": 2,
    "prompt": "¿Dónde encuentra Strange una comunidad que combate amenazas invisibles?",
    "answer": "Kamar-Taj",
    "aliases": [],
    "distractors": [
      "Asgard",
      "Wakanda",
      "Xandar"
    ],
    "explanation": "Kamar-Taj funciona como primera línea de defensa de la realidad.",
    "source": "https://movies.disney.com/doctor-strange"
  },
  {
    "id": "story-23",
    "work": "The Avengers",
    "topic": "obediencia",
    "tier": 3,
    "prompt": "En Stuttgart, ¿qué orden da Loki a la multitud?",
    "answer": "Arrodillarse",
    "aliases": [],
    "distractors": [
      "Evacuar la plaza",
      "Entregar sus teléfonos",
      "Guardar silencio durante una hora"
    ],
    "explanation": "Intenta imponer su autoridad exigiendo sumisión pública.",
    "source": "The Avengers (2012), escena de Stuttgart"
  },
  {
    "id": "story-24",
    "work": "Thor: The Dark World",
    "topic": "custodia",
    "tier": 3,
    "prompt": "¿A quién llevan Sif y Volstagg el Éter para separar dos gemas?",
    "answer": "El Coleccionista",
    "aliases": [
      "The Collector"
    ],
    "distractors": [
      "Nick Fury",
      "Heimdall",
      "Odin"
    ],
    "explanation": "El equipo decide evitar que dos gemas permanezcan juntas en Asgard.",
    "source": "https://d23.com/road-avengers-infinity-war-told-end-credits/"
  }
]
$stories$::jsonb) entry
on conflict(id) do nothing;

insert into marvelleague.daily_question_bank(game,question)
select game, jsonb_build_object('prompt', item->>'prompt', 'answer',item->>'answer',
   'options',jsonb_build_array(item->>'answer') || (item->'distractors'))
from marvelleague.story_bank cross join (values('survival'),('speedrun')) as modes(game)
where marvelleague.valid_mode(jsonb_build_array(jsonb_build_object(
   'prompt', item->>'prompt','answer',item->>'answer',
   'options',jsonb_build_array(item->>'answer') || (item->'distractors'))),1)
on conflict do nothing;

insert into marvelleague.daily_question_bank(game,question)
select 'emoji',jsonb_build_object('prompt',prompt,'answer',solution,'options',options)
from (values
 ('Equipo · 🛡️ 🔨 🦾 🏹 🗽','Vengadores',array['Vengadores','Guardianes de la Galaxia','S.H.I.E.L.D.']),
 ('Equipo · 🦝 🌳 🎧 🚀 👥','Guardianes de la Galaxia',array['Vengadores','Guardianes de la Galaxia','S.H.I.E.L.D.']),
 ('Equipo · 🦅 🕵️ 👁️ 🚁','S.H.I.E.L.D.',array['Vengadores','Guardianes de la Galaxia','S.H.I.E.L.D.'])
) as teams(prompt,solution,options)
on conflict do nothing;
commit;
