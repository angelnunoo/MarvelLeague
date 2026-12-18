import { characters, works as series } from './catalogue.ts'
import { films } from '../films.ts'

// Fichas para Universo y el perfil. Los minijuegos siguen usando characters.json.
// Biografías originales, sin destripar giros. Nada de Avengers: Doomsday.

/** id | nombre (igual que el archivo de la foto) | alias | intérprete | papel */
const extra = `abomination|Abomination|Emil Blonsky|Tim Roth|Villano
agatha-harkness|Agatha Harkness|Agatha|Kathryn Hahn|Antihéroe
ajak|Ajak|La guía de los Eternos|Salma Hayek|Héroe
arishem|Arishem|El Celestial|David Kaye (voz)|Villano
arthur-harrow|Arthur Harrow|Harrow|Ethan Hawke|Villano
ben-grimm|Ben Grimm|La Cosa|Ebon Moss-Bachrach|Héroe
captain-carter|Captain Carter|Peggy Carter de otro universo|Hayley Atwell|Héroe
cassie-lang|Cassie Lang|Stature|Kathryn Newton|Héroe
cosmo|Cosmo|La perra cosmonauta|Maria Bakalova (voz)|Héroe
dar-benn|Dar-Benn|La Acusadora Kree|Zawe Ashton|Villano
daredevil|Daredevil|Matt Murdock|Charlie Cox|Héroe
deadpool|Deadpool|Wade Wilson|Ryan Reynolds|Antihéroe
death|Death|Rio Vidal|Aubrey Plaza|Villano
doc-ock|Doc Ock|Otto Octavius|Alfred Molina|Villano
druig|Druig|Eterno de la mente|Barry Keoghan|Héroe
echo|Echo|Maya Lopez|Alaqua Cox|Antihéroe
electro|Electro|Max Dillon|Jamie Foxx|Villano
frigga|Frigga|Reina de Asgard|Rene Russo|Secundario
giah|G'iah|Hija de Talos|Emilia Clarke|Antihéroe
galactus|Galactus|El devorador de mundos|Ralph Ineson|Villano
gilgamesh|Gilgamesh|El más fuerte de los Eternos|Ma Dong-seok|Héroe
gravik|Gravik|Líder rebelde Skrull|Kingsley Ben-Adir|Villano
green-goblin|Green Goblin|Norman Osborn|Willem Dafoe|Villano
happy-hogan|Happy Hogan|Harold Hogan|Jon Favreau|Secundario
he-who-remains|He Who Remains|El que Permanece|Jonathan Majors|Villano
iron-fist|Iron Fist|Danny Rand|Finn Jones|Héroe
jane-foster|Jane Foster|Mighty Thor|Natalie Portman|Héroe
janet-van-dyne|Janet van Dyne|La primera Avispa|Michelle Pfeiffer|Héroe
jessica-jones|Jessica Jones|Jewel|Krysten Ritter|Héroe
johnny-storm|Johnny Storm|La Antorcha Humana|Joseph Quinn|Héroe
kang|Kang el Conquistador|Kang|Jonathan Majors|Villano
khonshu|Khonshu|Dios de la luna|F. Murray Abraham (voz)|Antihéroe
kilgrave|Kilgrave|Kevin Thompson|David Tennant|Villano
kingo|Kingo|Estrella de Bollywood|Kumail Nanjiani|Héroe
kingpin|Kingpin|Wilson Fisk|Vincent D'Onofrio|Villano
kraglin|Kraglin|Kraglin Obfonteri|Sean Gunn|Secundario
lizard|Lizard|Curt Connors|Rhys Ifans|Villano
luke-cage|Luke Cage|Power Man|Mike Colter|Héroe
makkari|Makkari|La velocista eterna|Lauren Ridloff|Héroe
maria-hill|Maria Hill|Agente Hill|Cobie Smulders|Secundario
mobius|Mobius|Mobius M. Mobius|Owen Wilson|Secundario
monica-rambeau|Monica Rambeau|Photon|Teyonah Parris|Héroe
mr-fantastic|Mr. Fantastic|Reed Richards|Pedro Pascal|Héroe
ouroboros|Ouroboros|O.B.|Ke Huy Quan|Secundario
phastos|Phastos|El inventor eterno|Brian Tyree Henry|Héroe
quicksilver|Quicksilver|Pietro Maximoff|Aaron Taylor-Johnson|Héroe
ravonna-renslayer|Ravonna Renslayer|La jueza de la AVT|Gugu Mbatha-Raw|Villano
red-hulk|Red Hulk|Thaddeus Ross|Harrison Ford|Antihéroe
sandman|Sandman|Flint Marko|Thomas Haden Church|Villano
scarlet-scarab|Scarlet Scarab|Layla El-Faouly|May Calamawy|Héroe
scarlet-witch|Scarlet Witch|Wanda Maximoff|Elizabeth Olsen|Antihéroe
sentry|Sentry|Bob Reynolds|Lewis Pullman|Antihéroe
she-hulk|She-Hulk|Jennifer Walters|Tatiana Maslany|Héroe
sif|Sif|Lady Sif|Jaimie Alexander|Héroe
silver-surfer|Silver Surfer|Shalla-Bal|Julia Garner|Antihéroe
spider-man-andrew|Spider-Man (Andrew Garfield)|El Peter de Andrew Garfield|Andrew Garfield|Héroe
spider-man-tobey|Spider-Man (Tobey Maguire)|El Peter de Tobey Maguire|Tobey Maguire|Héroe
sprite|Sprite|La ilusionista eterna|Lia McHugh|Héroe
sue-storm|Sue Storm|La Mujer Invisible|Vanessa Kirby|Héroe
sylvie|Sylvie|Variante de Loki|Sophia Di Martino|Antihéroe
talos|Talos|General Skrull|Ben Mendelsohn|Secundario
thanos|Thanos|El Titán Loco|Josh Brolin|Villano
the-collector|The Collector|Taneleer Tivan|Benicio del Toro|Secundario
the-hood|The Hood|Parker Robbins|Anthony Ramos|Villano
the-leader|The Leader|Samuel Sterns|Tim Blake Nelson|Villano
the-punisher|The Punisher|Frank Castle|Jon Bernthal|Antihéroe
the-watcher|The Watcher|Uatu|Jeffrey Wright (voz)|Secundario
may-parker|Tía May|May Parker|Marisa Tomei|Secundario
us-agent|U.S. Agent|John Walker|Wyatt Russell|Antihéroe
valentina|Valentina Allegra de Fontaine|Val|Julia Louis-Dreyfus|Villano
white-vision|White Vision|Visión Blanco|Paul Bettany|Antihéroe
wiccan|Wiccan|Billy Kaplan|Joe Locke|Héroe
wolverine|Wolverine|Logan|Hugh Jackman|Antihéroe
wonder-man|Wonder Man|Simon Williams|Yahya Abdul-Mateen II|Héroe
xialing|Xialing|Xu Xialing|Meng'er Zhang|Antihéroe`

const bios: Record<string, string> = {
  'iron-man': 'Genio, millonario y fabricante de armas que cambia de rumbo tras un secuestro y se construye una armadura. Es el primer pilar de los Vengadores y el mentor de Peter Parker.',
  hulk: 'El doctor Bruce Banner, físico brillante, se transforma en un gigante verde a raíz de un experimento con radiación gamma. Buena parte de su historia es aprender a convivir con él.',
  'black-widow': 'Espía y asesina formada desde niña en la Sala Roja. Deja ese pasado atrás para trabajar en S.H.I.E.L.D. y se convierte en el corazón de los Vengadores.',
  'captain-america': 'Un chico frágil de Brooklyn que recibe el suero del supersoldado en la Segunda Guerra Mundial. Despierta décadas después y lidera a los Vengadores con su escudo.',
  thor: 'Príncipe de Asgard y dios del trueno. Empieza siendo un heredero arrogante y va aprendiendo humildad mientras protege la Tierra y los Nueve Reinos.',
  loki: 'El hermano adoptivo de Thor, maestro del engaño. Pasa de enemigo de la Tierra a una figura mucho más compleja, con serie propia.',
  hawkeye: 'Clint Barton, arquero de S.H.I.E.L.D. que no falla un tiro. Sin superpoderes, combina puntería, sentido común y una familia a la que proteger.',
  'nick-fury': 'Director de S.H.I.E.L.D. y cerebro detrás de la Iniciativa Vengadores. Siempre guarda un secreto más de los que cuenta.',
  'star-lord': 'Peter Quill, niño de la Tierra criado por piratas espaciales. Lidera a los Guardianes de la Galaxia con su música de los setenta y ochenta.',
  gamora: 'Guerrera criada por Thanos como arma. Rompe con él y encuentra en los Guardianes una familia distinta.',
  rocket: 'Un mapache modificado genéticamente, piloto y experto en armas. Su mal humor esconde un pasado muy duro.',
  groot: 'Un árbol andante que solo sabe decir su nombre. Leal hasta el extremo y compañero inseparable de Rocket.',
  drax: 'Guerrero que entiende todo al pie de la letra. Se une a los Guardianes buscando venganza y acaba quedándose por cariño.',
  'doctor-strange': 'Cirujano arrogante que pierde el uso preciso de sus manos y descubre las artes místicas. Termina protegiendo la realidad desde su santuario de Nueva York.',
  'black-panther': 'T’Challa, rey de Wakanda, protegido por un traje de vibranio y la fuerza de la hierba en forma de corazón. Debe decidir qué papel tiene su país en el mundo.',
  'spider-man': 'Peter Parker, adolescente de Queens con poderes de araña. Intenta compaginar el instituto con ser un héroe de barrio.',
  'captain-marvel': 'Carol Danvers, piloto de la Fuerza Aérea que obtiene un poder cósmico. Recupera sus recuerdos y se convierte en una de las heroínas más fuertes.',
  'kate-bishop': 'Arquera joven y entusiasta, admiradora de Clint Barton desde niña. Se mete en un lío navideño que la convierte en su compañera.',
  'ms-marvel': 'Kamala Khan, adolescente de Jersey City y fan de los héroes. Un brazalete familiar le da poderes propios.',
  'moon-knight': 'Marc Spector, mercenario con identidad disociativa al servicio de un dios egipcio. Comparte cuerpo con Steven Grant, un empleado de museo.',
  'war-machine': 'James Rhodes, militar y mejor amigo de Tony Stark. Pilota su propia armadura y pone la disciplina donde Tony pone la improvisación.',
  'pepper-potts': 'Asistente de Tony que acaba dirigiendo Industrias Stark. Es la persona que mantiene su vida en pie.',
  'obadiah-stane': 'Socio de la familia Stark y mentor aparente de Tony. Su ambición lo lleva a construir su propia armadura gigante.',
  'phil-coulson': 'Agente de S.H.I.E.L.D. educado, eficaz y gran fan del Capitán América. Es el pegamento entre los héroes.',
  whiplash: 'Ivan Vanko, físico ruso que culpa a los Stark de la ruina de su padre. Ataca con látigos cargados de energía.',
  'red-skull': 'Johann Schmidt, jefe de HYDRA obsesionado con el poder del Teseracto. Es el gran enemigo del primer Capitán América.',
  'winter-soldier': 'Bucky Barnes, amigo de infancia de Steve convertido en asesino programado. Su camino es recuperar quién era.',
  'peggy-carter': 'Agente británica clave en el programa del supersoldado y fundadora de S.H.I.E.L.D. Tiene serie propia en la posguerra.',
  odin: 'Padre de Todo y rey de Asgard. Su pasado conquistador pesa sobre sus hijos.',
  heimdall: 'Guardián del Bifröst, capaz de ver casi todo lo que ocurre en los Nueve Reinos.',
  'aldrich-killian': 'Científico despreciado por Tony que regresa con el tratamiento Extremis y un plan bien disfrazado.',
  malekith: 'Líder de los elfos oscuros que quiere devolver el universo a la oscuridad usando el Éter.',
  falcon: 'Sam Wilson, veterano de rescate con alas mecánicas. Amigo leal de Steve que acaba llevando su propio legado.',
  'sharon-carter': 'Sobrina de Peggy y agente de S.H.I.E.L.D. Ayuda a Steve a un precio muy alto para su carrera.',
  nebula: 'Hija de Thanos, reconstruida pieza a pieza. De enemiga de su hermana Gamora a miembro de los Guardianes.',
  ronan: 'Fanático Kree que no acepta la paz con Xandar y busca una reliquia capaz de arrasar planetas.',
  yondu: 'Capitán de los Saqueadores, con una flecha que obedece a su silbido. Crio a Peter Quill a su manera.',
  ultron: 'Inteligencia artificial creada para proteger el planeta que concluye que el problema es la humanidad.',
  vision: 'Androide nacido de la tecnología de Ultrón, J.A.R.V.I.S. y una Gema del Infinito. Sereno y profundamente humano.',
  'ant-man': 'Scott Lang, ladrón con buen corazón que hereda un traje capaz de encogerlo. Lo hace todo por su hija.',
  'hank-pym': 'Científico descubridor de las partículas Pym y primer Hombre Hormiga. Desconfiado, sobre todo de los Stark.',
  wasp: 'Hope van Dyne, hija de Hank. Lista para llevar el traje mucho antes de que su padre lo admitiera.',
  yellowjacket: 'Darren Cross, discípulo de Pym que replica su tecnología para venderla como arma.',
  zemo: 'Exmilitar de Sokovia que, sin poderes, se propone romper a los Vengadores desde dentro.',
  wong: 'Bibliotecario de Kamar-Taj, serio y certero. Acaba siendo Hechicero Supremo.',
  'ancient-one': 'Maestra milenaria de las artes místicas que abre a Strange las puertas de otras dimensiones.',
  mordo: 'Hechicero estricto que entrena a Strange y se desencanta al ver que las reglas se rompen.',
  kaecilius: 'Antiguo alumno de Kamar-Taj que busca la vida eterna pactando con la Dimensión Oscura.',
  mantis: 'Empática capaz de sentir y calmar las emociones con el tacto. Se une a los Guardianes.',
  ego: 'Un Celestial con forma de planeta y de hombre, que dice ser el padre de Peter Quill.',
  vulture: 'Adrian Toomes, contratista que se queda sin trabajo y empieza a traficar con tecnología alienígena con sus alas.',
  mj: 'Compañera de Peter, observadora y sarcástica. Acaba siendo mucho más que una amiga.',
  'ned-leeds': 'El mejor amigo de Peter y su «hombre en la silla».',
  hela: 'Diosa de la muerte y primogénita de Odín, encerrada durante milenios. Regresa para reclamar Asgard.',
  valkyrie: 'Superviviente de las guerreras de élite de Asgard que recupera su causa tras años huyendo.',
  korg: 'Kronan de piedra, voz suave y vocación revolucionaria. Amigo de Thor desde Sakaar.',
  grandmaster: 'Excéntrico gobernante de Sakaar que se entretiene con combates de gladiadores.',
  shuri: 'Princesa de Wakanda e ingeniera prodigiosa, responsable de su tecnología más avanzada.',
  okoye: 'General de las Dora Milaje, disciplinada y letal con la lanza.',
  nakia: 'Espía de Wakanda convencida de que su país debe ayudar fuera de sus fronteras.',
  killmonger: 'Erik Stevens, soldado marcado por una herida familiar que reclama el trono de Wakanda.',
  mbaku: 'Líder de la tribu Jabari, orgulloso y con humor, que vive en las montañas de Wakanda.',
  'ulysses-klaue': 'Traficante de armas que lleva años robando vibranio.',
  ghost: 'Ava Starr, atraviesa la materia por un accidente que no deja de dolerle.',
  'yon-rogg': 'Comandante Kree que entrena a Carol y le cuenta solo una parte de la verdad.',
  mysterio: 'Quentin Beck, especialista en efectos e ilusiones que se presenta como un héroe de otro mundo.',
  yelena: 'Hermana adoptiva de Natasha, formada en la Sala Roja. Directa, divertida y con su chaleco lleno de bolsillos.',
  'red-guardian': 'Alexei Shostakov, el supersoldado soviético, nostálgico de sus días de gloria.',
  taskmaster: 'Combatiente que copia al instante los movimientos de cualquier rival.',
  'shang-chi': 'Hijo de un señor de la guerra, entrenado para matar, que huye a San Francisco hasta que su pasado lo encuentra.',
  katy: 'La mejor amiga de Shang-Chi, conductora temeraria que descubre su puntería.',
  wenwu: 'Padre de Shang-Chi y dueño de los Diez Anillos, con siglos de historia a la espalda.',
  sersi: 'Eterna capaz de transformar la materia y muy unida a la humanidad.',
  ikaris: 'El Eterno que vuela y dispara energía por los ojos, fiel a su misión por encima de todo.',
  thena: 'Guerrera eterna que forja armas de energía y lucha contra sus propios recuerdos.',
  namor: 'Rey de la ciudad submarina de Talokan, con alas en los tobillos y un gran rencor al mundo de la superficie.',
  ironheart: 'Riri Williams, estudiante prodigio que construye su propia armadura.',
  'america-chavez': 'Joven que abre portales con forma de estrella entre universos.',
  gorr: 'Un padre desengañado que empuña una espada capaz de matar dioses.',
  'adam-warlock': 'Ser creado por los Soberanos, poderosísimo y todavía muy inocente.',
  'high-evolutionary': 'Científico obsesionado con fabricar especies perfectas. Ligado al pasado de Rocket.',
  abomination: 'Soldado que se somete a experimentos para igualar a Hulk y acaba convertido en un monstruo.',
  'agatha-harkness': 'Bruja centenaria, astuta y teatral, que se cruza con Wanda en Westview y busca recuperar su poder.',
  ajak: 'Eterna sanadora que transmite al grupo las órdenes de los Celestiales.',
  arishem: 'Celestial gigantesco que envió a los Eternos a la Tierra con una misión.',
  'arthur-harrow': 'Líder sereno e inquietante de un culto que quiere juzgar a la gente antes de que actúe.',
  'ben-grimm': 'Piloto convertido en un hombre de roca. Gruñón, noble y alma de los Cuatro Fantásticos.',
  'captain-carter': 'En otro universo es Peggy quien recibe el suero y lucha con su propio escudo.',
  'cassie-lang': 'La hija de Scott Lang, activista y con su propio traje de cambio de tamaño.',
  cosmo: 'Perra del programa espacial soviético con poderes telequinéticos. Vive en Knowhere.',
  'dar-benn': 'Líder Kree que quiere salvar su planeta a costa de otros.',
  daredevil: 'Abogado ciego de día y vigilante de Hell’s Kitchen de noche, con los demás sentidos extraordinarios.',
  deadpool: 'Mercenario deslenguado que se cura de casi todo y habla con el público.',
  death: 'La Muerte en persona, con una historia antigua junto a Agatha.',
  'doc-ock': 'Científico brillante con cuatro tentáculos mecánicos fusionados a su espalda, llegado de otro universo.',
  druig: 'Eterno capaz de controlar mentes, cansado de ver a la humanidad hacerse daño.',
  echo: 'Luchadora sorda de la Mafia del Chándal que busca respuestas sobre su familia.',
  electro: 'Ingeniero ignorado por todos que acaba convertido en electricidad viva.',
  frigga: 'Reina de Asgard, hechicera y la persona que mejor entiende a Loki.',
  giah: 'Joven Skrull que crece entre la lealtad a su padre y la rabia de su pueblo.',
  galactus: 'Entidad cósmica colosal que sobrevive consumiendo planetas.',
  gilgamesh: 'Eterno de fuerza descomunal y gran cocinero, protector de Thena.',
  gravik: 'Refugiado Skrull convertido en cabecilla de una insurrección secreta en la Tierra.',
  'green-goblin': 'Empresario con una segunda personalidad violenta y un planeador, llegado de otro universo.',
  'happy-hogan': 'Chófer, guardaespaldas y amigo de Tony. Luego vigila a Peter con poca paciencia.',
  'he-who-remains': 'El misterioso responsable de la línea temporal que vigila la AVT.',
  'iron-fist': 'Heredero de una empresa que regresa tras años en un monasterio, con un puño capaz de brillar.',
  'jane-foster': 'Astrofísica que conoce a Thor cuando cae en Nuevo México y llega a empuñar Mjolnir.',
  'janet-van-dyne': 'Heroína original con Hank Pym, que pasó décadas en el Reino Cuántico.',
  'jessica-jones': 'Detective privada con superfuerza, sarcástica y marcada por lo que le hicieron.',
  'johnny-storm': 'El más joven de los Cuatro Fantásticos: se envuelve en llamas y vuela.',
  kang: 'Viajero del tiempo estratega, atrapado en el Reino Cuántico.',
  khonshu: 'Dios egipcio de la luna, exigente y burlón, que usa a Marc como su puño.',
  kilgrave: 'Hombre cuyas órdenes nadie puede desobedecer. La pesadilla de Jessica Jones.',
  kingo: 'Eterno que lanza proyectiles de energía y lleva un siglo haciendo cine.',
  kingpin: 'Magnate del crimen de Nueva York, enorme, educado y brutal.',
  kraglin: 'Segundo de Yondu que hereda su flecha y aprende a usarla.',
  lizard: 'Científico que intentó regenerar su brazo y se transformó en un reptil.',
  'luke-cage': 'Hombre de piel impenetrable que protege Harlem.',
  makkari: 'Eterna supersónica y sorda, apasionada de coleccionar objetos.',
  'maria-hill': 'Mano derecha de Nick Fury, eficaz bajo cualquier presión.',
  mobius: 'Analista de la AVT con mucha paciencia que se hace amigo de Loki.',
  'monica-rambeau': 'Hija de la piloto Maria Rambeau y agente que obtiene el poder de absorber energía.',
  'mr-fantastic': 'El científico más brillante de su mundo, con un cuerpo que se estira.',
  ouroboros: 'El entrañable técnico de la AVT que lo ha arreglado todo durante siglos.',
  phastos: 'Eterno inventor, impulsor silencioso del progreso humano.',
  quicksilver: 'Hermano gemelo de Wanda, rapidísimo y protector.',
  'ravonna-renslayer': 'Alto cargo de la AVT que defiende la institución a toda costa.',
  'red-hulk': 'Militar obsesionado durante años con Hulk, convertido después en presidente.',
  sandman: 'Ladrón de otro universo cuyo cuerpo es arena.',
  'scarlet-scarab': 'Arqueóloga aventurera y esposa de Marc que acaba siendo avatar de una diosa.',
  'scarlet-witch': 'Huérfana de Sokovia con un poder que altera la realidad. Vengadora marcada por la pérdida.',
  sentry: 'Un hombre corriente que recibe un poder inmenso, difícil de controlar.',
  'she-hulk': 'Abogada y prima de Bruce Banner, que controla su versión gigante mucho mejor que él.',
  sif: 'Guerrera de Asgard y compañera de batallas de Thor desde niños.',
  'silver-surfer': 'Heraldo plateado que surca el espacio en una tabla y anuncia la llegada de Galactus.',
  'spider-man-andrew': 'Un Peter Parker de otro universo, que arrastra una pérdida que no se perdona.',
  'spider-man-tobey': 'Un Peter Parker veterano de otro universo, con telarañas orgánicas.',
  sprite: 'Eterna que crea ilusiones y está atrapada en un cuerpo de niña.',
  'sue-storm': 'Científica y diplomática capaz de volverse invisible y crear campos de fuerza.',
  sylvie: 'Variante de Loki que lleva toda la vida huyendo de la AVT.',
  talos: 'Jefe de los refugiados Skrull y aliado de Fury, con mucho sentido del humor.',
  thanos: 'Titán decidido a borrar media población del universo reuniendo las Gemas del Infinito.',
  'the-collector': 'Coleccionista de rarezas cósmicas con museo en Knowhere.',
  'the-hood': 'Ladrón de Chicago cuya capa le da poderes oscuros.',
  'the-leader': 'Científico transformado por la sangre gamma en una mente prodigiosa y vengativa.',
  'the-punisher': 'Exmarine que hace la guerra al crimen por su cuenta tras perder a su familia.',
  'the-watcher': 'Ser cósmico que observa el multiverso y narra lo que pudo haber sido.',
  'may-parker': 'La tía y única familia de Peter, activista y enorme apoyo.',
  'us-agent': 'Soldado condecorado elegido como nuevo Capitán América, con un carácter muy distinto al original.',
  valentina: 'Directora de inteligencia con agenda propia que recluta a gente con pasado.',
  'white-vision': 'Un Visión reconstruido, sin color y en busca de sus recuerdos.',
  wiccan: 'Adolescente con magia caótica que emprende el Camino de las Brujas.',
  wolverine: 'Mutante con garras de adamantium y curación acelerada, sacado de otro universo.',
  'wonder-man': 'Actor que persigue su gran papel mientras oculta unos poderes.',
  xialing: 'Hermana de Shang-Chi, que levantó por su cuenta un imperio de peleas en Macao.',
}

/** Quién sale en cada título (cameos relevantes incluidos). */
const appearances: Record<string, string> = {
  'Iron Man': 'iron-man war-machine pepper-potts obadiah-stane phil-coulson nick-fury happy-hogan',
  'The Incredible Hulk': 'hulk abomination the-leader red-hulk iron-man',
  'Iron Man 2': 'iron-man war-machine pepper-potts whiplash black-widow nick-fury phil-coulson happy-hogan',
  Thor: 'thor loki odin frigga heimdall sif jane-foster phil-coulson hawkeye nick-fury',
  'Captain America: The First Avenger': 'captain-america red-skull winter-soldier peggy-carter nick-fury',
  'The Avengers': 'iron-man hulk black-widow captain-america thor loki hawkeye nick-fury maria-hill phil-coulson pepper-potts thanos',
  'Iron Man 3': 'iron-man war-machine pepper-potts happy-hogan aldrich-killian hulk',
  'Thor: The Dark World': 'thor loki odin frigga heimdall sif jane-foster malekith captain-america the-collector',
  'Captain America: The Winter Soldier': 'captain-america black-widow nick-fury maria-hill falcon winter-soldier sharon-carter peggy-carter quicksilver scarlet-witch',
  'Guardians of the Galaxy': 'star-lord gamora rocket groot drax nebula ronan yondu kraglin the-collector thanos cosmo',
  'Avengers: Age of Ultron': 'iron-man hulk black-widow captain-america thor hawkeye nick-fury maria-hill ultron vision war-machine falcon peggy-carter heimdall ulysses-klaue quicksilver scarlet-witch thanos',
  'Ant-Man': 'ant-man hank-pym wasp yellowjacket falcon peggy-carter winter-soldier captain-america cassie-lang janet-van-dyne',
  'Captain America: Civil War': 'iron-man captain-america black-widow hawkeye war-machine falcon winter-soldier vision scarlet-witch black-panther spider-man ant-man zemo sharon-carter may-parker red-hulk',
  'Doctor Strange': 'doctor-strange wong ancient-one mordo kaecilius thor',
  'Guardians of the Galaxy Vol. 2': 'star-lord gamora rocket groot drax nebula mantis ego yondu kraglin adam-warlock',
  'Spider-Man: Homecoming': 'spider-man vulture mj ned-leeds may-parker iron-man happy-hogan captain-america pepper-potts',
  'Thor: Ragnarok': 'thor loki hulk hela valkyrie korg grandmaster odin heimdall doctor-strange black-widow',
  'Black Panther': 'black-panther shuri okoye nakia killmonger mbaku ulysses-klaue winter-soldier',
  'Avengers: Infinity War': 'thanos iron-man thor hulk loki captain-america black-widow doctor-strange wong spider-man black-panther star-lord gamora rocket groot drax nebula mantis vision scarlet-witch war-machine falcon winter-soldier okoye shuri mbaku heimdall nick-fury maria-hill pepper-potts ned-leeds red-skull the-collector',
  'Ant-Man and the Wasp': 'ant-man wasp hank-pym janet-van-dyne ghost cassie-lang',
  'Captain Marvel': 'captain-marvel nick-fury phil-coulson talos ronan yon-rogg monica-rambeau captain-america black-widow hulk war-machine',
  'Avengers: Endgame': 'thanos iron-man captain-america thor hulk black-widow hawkeye ant-man war-machine rocket nebula captain-marvel pepper-potts happy-hogan spider-man doctor-strange wong black-panther shuri okoye mbaku scarlet-witch falcon winter-soldier star-lord gamora drax groot mantis valkyrie korg loki frigga jane-foster ancient-one peggy-carter wasp hank-pym janet-van-dyne cassie-lang nick-fury maria-hill may-parker red-hulk kraglin cosmo',
  'Spider-Man: Far From Home': 'spider-man mysterio mj ned-leeds may-parker happy-hogan nick-fury maria-hill talos iron-man',
  'Black Widow': 'black-widow yelena red-guardian taskmaster valentina red-hulk',
  'Shang-Chi and the Legend of the Ten Rings': 'shang-chi katy wenwu xialing wong abomination captain-marvel hulk',
  Eternals: 'sersi ikaris thena ajak kingo sprite phastos makkari druig gilgamesh arishem thanos',
  'Spider-Man: No Way Home': 'spider-man spider-man-tobey spider-man-andrew green-goblin doc-ock electro sandman lizard doctor-strange wong mj ned-leeds may-parker happy-hogan daredevil',
  'Doctor Strange in the Multiverse of Madness': 'doctor-strange scarlet-witch america-chavez wong mordo captain-carter monica-rambeau mr-fantastic',
  'Thor: Love and Thunder': 'thor jane-foster valkyrie korg gorr star-lord gamora rocket groot drax nebula mantis kraglin sif heimdall',
  'Black Panther: Wakanda Forever': 'shuri okoye nakia mbaku namor ironheart valentina killmonger',
  'Ant-Man and the Wasp: Quantumania': 'ant-man wasp hank-pym janet-van-dyne cassie-lang kang',
  'Guardians of the Galaxy Vol. 3': 'star-lord gamora rocket groot drax nebula mantis high-evolutionary adam-warlock cosmo kraglin',
  'The Marvels': 'captain-marvel ms-marvel monica-rambeau nick-fury dar-benn valkyrie kate-bishop',
  'Deadpool & Wolverine': 'deadpool wolverine happy-hogan',
  'Captain America: Brave New World': 'falcon red-hulk the-leader sharon-carter winter-soldier',
  'Thunderbolts*': 'yelena winter-soldier red-guardian ghost taskmaster us-agent sentry valentina',
  'The Fantastic Four: First Steps': 'mr-fantastic sue-storm ben-grimm johnny-storm galactus silver-surfer',
  'Spider-Man: Brand New Day': 'spider-man mj ned-leeds the-punisher hulk',
  WandaVision: 'scarlet-witch vision white-vision agatha-harkness monica-rambeau wiccan',
  'The Falcon and the Winter Soldier': 'falcon winter-soldier us-agent zemo sharon-carter valentina',
  Loki: 'loki sylvie mobius ravonna-renslayer he-who-remains ouroboros',
  'What If...?': 'the-watcher captain-carter doctor-strange killmonger thor loki iron-man ultron',
  Hawkeye: 'hawkeye kate-bishop yelena echo kingpin',
  'Moon Knight': 'moon-knight khonshu arthur-harrow scarlet-scarab',
  'Ms. Marvel': 'ms-marvel captain-marvel',
  'I Am Groot': 'groot',
  'She-Hulk: Attorney at Law': 'she-hulk hulk abomination wong daredevil',
  'Secret Invasion': 'nick-fury talos giah gravik maria-hill war-machine valentina',
  Echo: 'echo kingpin daredevil',
  'Agatha All Along': 'agatha-harkness wiccan death',
  'Your Friendly Neighborhood Spider-Man': 'spider-man daredevil',
  'Daredevil: Born Again': 'daredevil kingpin the-punisher',
  Ironheart: 'ironheart the-hood',
  'Eyes of Wakanda': '',
  'Marvel Zombies': 'ms-marvel ironheart yelena red-guardian scarlet-witch',
  'Wonder Man': 'wonder-man',
  VisionQuest: 'white-vision',
  'Agents of S.H.I.E.L.D.': 'phil-coulson maria-hill sif nick-fury',
  'Agent Carter': 'peggy-carter',
  Daredevil: 'daredevil kingpin the-punisher',
  'Jessica Jones': 'jessica-jones kilgrave luke-cage',
  'Luke Cage': 'luke-cage',
  'Iron Fist': 'iron-fist',
  'The Defenders': 'daredevil jessica-jones luke-cage iron-fist',
  Inhumans: '',
  'The Punisher': 'the-punisher',
  Runaways: '',
  'Cloak & Dagger': '',
}

export const slug = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Todos los títulos, en orden de estreno. */
export const titles = [
  ...films.map(([title, released]) => ({ title: String(title), released: String(released), kind: 'film' as const })),
  ...series.filter(item => !films.some(([title]) => title === item.title)).map(item => ({ title: item.title, released: item.released, kind: item.kind as 'film' | 'series' })),
].sort((a, b) => a.released.localeCompare(b.released))

const appearing = new Map(Object.entries(appearances).map(([title, ids]) => [title, new Set(ids.split(' ').filter(Boolean))]))
const worksOf = (id: string, known: readonly string[] = []) => titles.filter(item => appearing.get(item.title)?.has(id) || known.includes(item.title)).map(item => item.title)

export type Profiled = { id: string; name: string; alias: string; actor: string; role: string; bio: string; works: string[] }

export const roster: Profiled[] = [
  ...characters.map(item => ({ id: item.id as string, name: item.name, alias: item.alias, actor: item.actor, role: item.role,
    bio: bios[item.id] ?? '', works: worksOf(item.id, item.works) })),
  ...extra.split('\n').map(line => {
    const [id, name, alias, actor, role] = line.split('|')
    return { id, name, alias, actor, role, bio: bios[id] ?? '', works: worksOf(id) }
  }),
]
