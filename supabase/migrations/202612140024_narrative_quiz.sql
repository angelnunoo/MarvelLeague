begin;

create table marvelleague.narrative_quiz_bank (
  id text primary key,
  item jsonb not null
);
alter table marvelleague.narrative_quiz_bank enable row level security;

insert into marvelleague.narrative_quiz_bank(id,item)
select item->>'id', item from jsonb_array_elements($bank$[
  {
    "id": "iron-man-identity",
    "works": [
      "Iron Man"
    ],
    "prompt": "¿Qué hace Tony Stark que vuelve inútil la coartada que le preparan al final de la película?",
    "options": [
      "Afirma en público que es Iron Man",
      "Lee la coartada completa",
      "Entrega la armadura a Rhodey",
      "Culpa a un piloto anónimo"
    ],
    "answer": "Afirma en público que es Iron Man",
    "explanation": "Tony se aparta de la versión preparada y reconoce su identidad.",
    "reasoning": true
  },
  {
    "id": "avengers-portal",
    "works": [
      "The Avengers"
    ],
    "prompt": "¿Qué objeto permite a Natasha cerrar el portal sobre Nueva York?",
    "options": [
      "El cetro de Loki",
      "El escudo del Capitán América",
      "El martillo de Thor",
      "El reactor de Tony"
    ],
    "answer": "El cetro de Loki",
    "explanation": "Natasha usa el cetro para desactivar el portal abierto por el Teseracto.",
    "reasoning": true
  },
  {
    "id": "guardians-orb",
    "works": [
      "Guardians of the Galaxy"
    ],
    "prompt": "¿Qué robo convierte a Peter Quill en objetivo de Ronan?",
    "options": [
      "El del Orbe",
      "El de una nave de Ronan",
      "El de un mapa a Xandar",
      "El de una insignia de los Nova Corps"
    ],
    "answer": "El del Orbe",
    "explanation": "Ronan codicia el Orbe que Quill se lleva al comienzo de la película.",
    "reasoning": false
  },
  {
    "id": "dark-world-separation",
    "works": [
      "Thor: The Dark World"
    ],
    "prompt": "¿Por qué Sif y Volstagg entregan el Éter al Coleccionista?",
    "options": [
      "Para evitar reunir dos gemas en Asgard",
      "Para fundirlo con el Teseracto",
      "Para devolverlo a Malekith",
      "Para reparar el Bifröst"
    ],
    "answer": "Para evitar reunir dos gemas en Asgard",
    "explanation": "Sif y Volstagg explican que el Teseracto ya está en Asgard.",
    "reasoning": true
  },
  {
    "id": "endgame-aftermath",
    "works": [
      "Avengers: Endgame",
      "Avengers: Infinity War"
    ],
    "prompt": "¿Qué hecho de la película anterior obliga a los Vengadores supervivientes a reagruparse?",
    "options": [
      "Thanos hizo desaparecer a la mitad de los seres vivos",
      "El equipo perdió el acceso a su base",
      "Los Vengadores se quedaron sin suministros",
      "Un terremoto destruyó Nueva York"
    ],
    "answer": "Thanos hizo desaparecer a la mitad de los seres vivos",
    "explanation": "Los supervivientes intentan revertir las consecuencias del chasquido de Thanos.",
    "reasoning": true
  },
  {
    "id": "hawkeye-archers",
    "works": [
      "Hawkeye"
    ],
    "prompt": "¿Quién termina colaborando con Clint Barton como arquera?",
    "options": [
      "Kate Bishop",
      "Maya Lopez",
      "Yelena Belova",
      "Eleanor Bishop"
    ],
    "answer": "Kate Bishop",
    "explanation": "La serie reúne a Clint Barton y Kate Bishop.",
    "reasoning": false
  },
  {
    "id": "black-panther-challenge",
    "works": [
      "Black Panther"
    ],
    "prompt": "¿Qué decisión le permite a Killmonger reclamar el trono con el procedimiento tradicional?",
    "options": [
      "Desafiar a T’Challa a combate ritual",
      "Convocar una votación popular",
      "Asumir el cargo de jefe militar",
      "Pedir al consejo un nombramiento provisional"
    ],
    "answer": "Desafiar a T’Challa a combate ritual",
    "explanation": "Killmonger invoca su derecho a desafiar a T’Challa por el trono.",
    "reasoning": true
  },
  {
    "id": "strange-loop",
    "works": [
      "Doctor Strange"
    ],
    "prompt": "¿Qué convence a Dormammu de aceptar un trato?",
    "options": [
      "Queda atrapado en un bucle temporal",
      "Pierde el control de la Dimensión Oscura",
      "Strange le ofrece un nuevo mundo",
      "Los Maestros lo expulsan en un duelo"
    ],
    "answer": "Queda atrapado en un bucle temporal",
    "explanation": "Strange repite el encuentro hasta que Dormammu acepta retirarse.",
    "reasoning": true
  },
  {
    "id": "ragnarok-asgard",
    "works": [
      "Thor: Ragnarok"
    ],
    "prompt": "¿Qué prioridad adopta Thor cuando comprende que no puede salvar Asgard de Hela?",
    "options": [
      "Evacuar a su gente",
      "Recuperar el Teseracto antes de partir",
      "Rescatar el trono del palacio",
      "Reconstruir el puente de inmediato"
    ],
    "answer": "Evacuar a su gente",
    "explanation": "Thor decide salvar a los habitantes y acepta la destrucción de su hogar.",
    "reasoning": true
  },
  {
    "id": "winter-soldier-shields",
    "works": [
      "Captain America: The Winter Soldier"
    ],
    "prompt": "¿Qué organización se descubre infiltrada en S.H.I.E.L.D.?",
    "options": [
      "HYDRA",
      "Una agencia independiente de seguridad",
      "La junta directiva de Stark Industries",
      "El ejército de los Estados Unidos"
    ],
    "answer": "HYDRA",
    "explanation": "HYDRA había crecido dentro de S.H.I.E.L.D. y pretendía usar el Proyecto Insight.",
    "reasoning": false
  },
  {
    "id": "civil-war-zemo",
    "works": [
      "Captain America: Civil War"
    ],
    "prompt": "¿Qué prueba usa Zemo para enfrentar a Tony con Steve y Bucky?",
    "options": [
      "Una grabación de la muerte de los padres de Tony",
      "Un informe sobre el accidente de Lagos",
      "Una copia de los Acuerdos de Sokovia",
      "Una grabación de la fuga de Bucky"
    ],
    "answer": "Una grabación de la muerte de los padres de Tony",
    "explanation": "Zemo muestra quién mató a los padres de Tony y provoca el enfrentamiento.",
    "reasoning": true
  },
  {
    "id": "ant-man-heist",
    "works": [
      "Ant-Man"
    ],
    "prompt": "¿Qué intenta impedir Hank Pym al reclutar a Scott Lang?",
    "options": [
      "Que Darren Cross distribuya la tecnología de reducción",
      "Que Scott vuelva a ejercer de ladrón",
      "Que Hope venda la empresa",
      "Que Darren tome el mando de los Vengadores"
    ],
    "answer": "Que Darren Cross distribuya la tecnología de reducción",
    "explanation": "El plan de Hank y Scott consiste en detener la venta de la tecnología de Yellowjacket.",
    "reasoning": true
  },
  {
    "id": "captain-marvel-goose",
    "works": [
      "Captain Marvel"
    ],
    "prompt": "¿Qué criatura devuelve el Teseracto en la oficina de Fury?",
    "options": [
      "Goose",
      "Rocket",
      "Groot",
      "Cosmo"
    ],
    "answer": "Goose",
    "explanation": "Goose expulsa el Teseracto en la escena de créditos.",
    "reasoning": false
  },
  {
    "id": "homecoming-prom",
    "works": [
      "Spider-Man: Homecoming"
    ],
    "prompt": "¿Qué descubre Peter cuando va a buscar a Liz para el baile?",
    "options": [
      "Que Adrian Toomes es su padre",
      "Que Liz trabaja para S.H.I.E.L.D.",
      "Que Tony dirige el instituto",
      "Que Ned compró la armadura de Toomes"
    ],
    "answer": "Que Adrian Toomes es su padre",
    "explanation": "Toomes abre la puerta de la casa de Liz y Peter descubre el vínculo familiar.",
    "reasoning": true
  },
  {
    "id": "iron-man-three-decoy",
    "works": [
      "Iron Man 3"
    ],
    "prompt": "¿Qué descubre Tony al encontrar al supuesto Mandarín?",
    "options": [
      "Que Trevor Slattery interpreta un papel",
      "Que es un agente infiltrado del Gobierno",
      "Que se trata de una armadura autónoma",
      "Que es un doble de Nick Fury"
    ],
    "answer": "Que Trevor Slattery interpreta un papel",
    "explanation": "Trevor es un actor usado para aparentar que el Mandarín dirige los ataques.",
    "reasoning": true
  },
  {
    "id": "thor-banishment",
    "works": [
      "Thor"
    ],
    "prompt": "¿Qué decisión de Thor precipita que Odín lo destierre?",
    "options": [
      "Ataca Jotunheim desafiando la tregua",
      "Abandona Asgard durante la coronación",
      "Se niega a recuperar su martillo",
      "Intenta entregar el trono a Loki"
    ],
    "answer": "Ataca Jotunheim desafiando la tregua",
    "explanation": "Odín castiga a Thor por su ataque a Jotunheim, que pone en peligro la tregua.",
    "reasoning": true
  }
]$bank$::jsonb) item
on conflict (id) do nothing;

create or replace function marvelleague.generate_quiz(target date) returns jsonb
language sql stable set search_path = '' as $$
  with representatives as (
    select distinct on (item->'works'->>0) id, item
    from marvelleague.narrative_quiz_bank
    order by item->'works'->>0, md5(target || ':quiz:v2:' || id), id
  ), chosen as (
    select id,item,md5(target || ':quiz:v2:' || id) as seed
    from representatives order by seed,id limit 10
  )
  select jsonb_agg(item || jsonb_build_object('options', (
    select jsonb_agg(option order by md5(seed || option), option)
    from jsonb_array_elements_text(item->'options') option
  )) order by seed,id)
  from chosen
$$;

create or replace function marvelleague.prepare_quiz(first_day date) returns integer
language plpgsql set search_path = '' as $$
declare inserted integer;
begin
  insert into marvelleague.daily(day,version,questions)
    select first_day + offset_days,2,marvelleague.generate_quiz(first_day + offset_days)
    from generate_series(0,7) as days(offset_days)
    on conflict do nothing;
  get diagnostics inserted = row_count;
  insert into marvelleague.generation_log(day,published) values(first_day,inserted);
  return inserted;
end;
$$;

commit;

