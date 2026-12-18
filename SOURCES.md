# Fuentes

Revisión de la ampliación del catálogo el 11 de diciembre de 2026. Las migraciones enlazan obras y perfiles de personajes con la tabla de procedencia. Los títulos se conservan en su forma original.

- Las primeras 23 fechas comerciales estadounidenses y sus fases proceden de [Rotten Tomatoes, estrenos del UCM](https://editorial.rottentomatoes.com/guide/marvel-movies-in-order/).
- Las 15 películas posteriores se comprobaron con [Disney+, guía de estrenos](https://www.disneyplus.com/explore/articles/marvel-movies-in-order), [lista de películas con fecha estadounidense](https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_films) y [fase seis y estrenos de Spider-Man](https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_Six). No se introdujeron estrenos futuros.
- Las series de Marvel Studios y las anteriores de Marvel Television se registran por fecha de debut, con fase cuando está verificada. [Series de Marvel Studios](https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Studios)), [series de Marvel Television](https://en.wikipedia.org/wiki/List_of_Marvel_Cinematic_Universe_television_series_(Marvel_Television)), [VisionQuest en Disney+](https://www.disneyplus.com/explore/articles/marvel-visionquest).
- Las fichas de práctica usan un subconjunto de personajes y apariciones. Las etiquetas de papel narrativo son editoriales. Los actores de Cast se vinculan al debut en pantalla. [Fase uno y reparto](https://en.wikipedia.org/wiki/Marvel_Cinematic_Universe%3A_Phase_One), [Disney, Guardianes de la Galaxia](https://movies.disney.com/marvels-guardians-of-the-galaxy), [D23, Guardianes de la Galaxia](https://d23.com/a-to-z/guardians-of-the-galaxy-film/), [Hawkeye en Disney+ Press](https://press.disneyplus.com/disney-plus/hawkeye/ep-1).
- Las preguntas de diálogos y poscréditos usan descripciones originales. [D23, escenas poscréditos](https://d23.com/road-avengers-infinity-war-told-end-credits/), [TIME, escenas poscréditos](https://time.com/5516692/marvel-post-credit-scenes-breakdown/), [escenas del UCM](https://en.wikipedia.org/wiki/Mid-credits_and_post-credits_scenes_in_the_Marvel_Cinematic_Universe).
- New York, Wakanda y el chasquido se documentan en las películas y guías asociadas. [Guía de Disney+](https://www.disneyplus.com/explore/articles/marvel-movies-in-order), [Infinity War](https://movies.disney.com/avengers-infinity-war), [Batalla de Wakanda](https://marvelcinematicuniverse.fandom.com/wiki/Battle_of_Wakanda).
- El icono y las portadas abstractas se crearon para MarvelLeague. Frames requiere material con permisos.
- Referencia de autenticación y seguridad. [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa), [Supabase Auth Admin](https://supabase.com/docs/reference/javascript/auth-admin-createuser), [Supabase TLS](https://supabase.com/docs/guides/platform/ssl-enforcement).

## Quiz narrativo

- El banco `src/content/quiz.json` registra las obras que sustentan el enunciado y la explicación de cada pregunta. Las tres alternativas incorrectas son distractores redactados para la pregunta y la explicación resume la escena en palabras propias. Para Endgame, Guardianes y Hawkeye se contrastaron las sinopsis oficiales. [Avengers: Endgame](https://movies.disney.com/avengers-endgame), [Guardians of the Galaxy](https://movies.disney.com/marvels-guardians-of-the-galaxy), [Hawkeye, episodio 1](https://press.disneyplus.com/disney-plus/hawkeye/ep-1).
- Las demás entradas toman como fuente primaria la película indicada en el campo `works`. Cuando interviene una obra adicional, como Infinity War para la pregunta sobre Endgame, el filtro de práctica exige ambas. [Guía del UCM en Disney+](https://www.disneyplus.com/explore/articles/marvel-movies-in-order).
- Las nuevas rondas de Emoji sobre Vengadores, Nova Corps y Kate Bishop se vinculan respectivamente a The Avengers, Guardians of the Galaxy y Hawkeye. Las dos películas y la serie sirven de fuente para las pistas y las explicaciones. [Guardians of the Galaxy](https://movies.disney.com/marvels-guardians-of-the-galaxy), [Hawkeye, episodio 1](https://press.disneyplus.com/disney-plus/hawkeye/ep-1).


## Ampliación del 17 de diciembre de 2026

- Personajes nuevos: cada ficha enlaza en `characters.json` el artículo de Wikipedia en inglés de su obra de debut. `scripts/add-characters.mjs` comprobó que el artículo menciona al intérprete y al personaje. Especie, habilidades, equipos, papel, nivel, alias en español y lista de apariciones son anotación editorial sin verificación automática.
- Preguntas nuevas de `quiz.json`: enunciados propios; `source` apunta al artículo de la obra. `scripts/add-questions.mjs` solo comprobó que el artículo existe, no cada hecho: queda pendiente una revisión editorial.
- Secuencias de sucesos, lugares, diálogos, escenas poscréditos, alineaciones, grupos de Connections y acertijos de Emoji: redacción propia a partir de las obras indicadas, sin verificación automática.
- No se han añadido imágenes ni fuentes externas.

## Arte de la interfaz · 17 y 18 de diciembre de 2026

- Los carteles, las portadas y los retratos sin foto son composiciones originales generadas por `src/art.tsx` (formas SVG, color e iniciales o título). No hay carteles ni imágenes oficiales porque Marvel y Disney no las publican con licencia libre.
- Los retratos de personajes usan fotos de cosplay, figuras y trajes del propio personaje en Wikimedia Commons (34 de 81), no de los intérpretes. `scripts/fetch-images.mjs <salida.json>` propone candidatas con licencia CC BY, CC BY-SA, CC0 o dominio público; se revisan a la vista y solo las elegidas se copian a `src/content/art.json` con autor, licencia y origen. No son imágenes oficiales de Marvel. Las imágenes se cargan desde `upload.wikimedia.org` y los créditos están en Universo → Créditos de las imágenes. Los demás personajes muestran el retrato original con iniciales.
- Si una foto no carga, queda el retrato original con las iniciales.

## Ilustraciones de personajes

`src/avatars.ts` contiene dibujos originales generados con formas SVG para este proyecto; no copian arte oficial ni usan imágenes externas.

## Fotos de personajes

`public/personajes/` contiene 81 imágenes aportadas por el propietario del proyecto, recortadas a 400×400. Parecen material promocional y fotogramas de las películas: su origen y licencia no están verificados. Sustituyen a las fotos de Wikimedia Commons de `src/content/art.json`, que ya no se muestran.

## Carteles y logo (18 de diciembre)
- `public/posters/`: copias recortadas de los carteles aportados por el propietario en `imagenes/`. Origen y licencia sin comprobar.
- `public/mark.svg`, `icon-192.png`, `icon-512.png`: dibujo original hecho para el proyecto.

## Preguntas difíciles (18 de diciembre)
- Redactadas para el proyecto. `scripts/add-hard-questions.mjs` exige que un término clave aparezca en el artículo de Wikipedia en inglés de la obra (URL guardada en cada pregunta). No revisa la respuesta completa.

## Fichas de personajes (18 de diciembre)
- Fotos nuevas: carpeta local aportada por la persona propietaria, recortadas a 400×400.
- Intérpretes, biografías y apariciones de `src/content/roster.ts`: redactadas para el proyecto a partir de conocimiento general, sin verificación automática contra una fuente.
- Datos de juego de `src/content/extra-characters.json` y preguntas de `scripts/hard-questions-new.mjs`: redactados para el proyecto de memoria; en las preguntas solo se comprueba que un término clave aparezca en Wikipedia.

- 18/12/2026: `title_cast` (migración 202612180038) se genera desde el propio reparto de `src/content/roster.ts` con `scripts/build-title-cast.mjs`; no añade fuentes externas.
