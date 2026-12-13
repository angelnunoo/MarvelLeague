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


## 13 de diciembre de 2026
Las pruebas y los desafíos reutilizan el catálogo interno de src/content, src/films.ts y el generador PostgreSQL generate_endgame. Sin datos ni imágenes externas nuevas.

## Banco narrativo de práctica · 13 de diciembre

Cada ficha de `src/content/stories.json` indica obra, fuente, tema y nivel. Redacción original. Las preguntas de Stuttgart y custodia reutilizan las escenas documentadas en `trivia.ts`. Los equipos de Emoji se basan en las afiliaciones registradas en `characters.json` y las dos alineaciones de `trivia.ts`.

- [Hawkeye](https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/)
- [WandaVision](https://thewaltdisneycompany.com/news/disney-reveals-a-first-look-at-marvel-studios-upcoming-series/)
- [Moon Knight](https://thewaltdisneycompany.com/news/every-amazing-disney-reveal-in-the-big-game/)
- [Ms. Marvel](https://thewaltdisneycompany.com/news/disney-debuts-first-looks-exclusive-footage-and-new-trailers-in-celebration-of-disney-day/)
- [Black Panther](https://movies.disney.com/black-panther)
- [Thor: Ragnarok](https://movies.disney.com/thor-ragnarok)
- [Ant-Man](https://movies.disney.com/ant-man)
- [Captain America: Civil War](https://movies.disney.com/captain-america-civil-war)
- [Captain America: The Winter Soldier](https://movies.disney.com/captain-america-the-winter-soldier)
- [Guardians of the Galaxy](https://movies.disney.com/marvels-guardians-of-the-galaxy)
- [Doctor Strange](https://movies.disney.com/doctor-strange)
- The Avengers (2012), escena de Stuttgart
- [Thor: The Dark World](https://d23.com/road-avengers-infinity-war-told-end-credits/)

Las comparaciones de estreno usan los datos ya documentados de films.ts y works.json anteriores a 2026. Las comparaciones de dos estrenos solo aceptan fechas distintas del mismo año. La serie y la película de un mismo nombre se diferencian en la redacción. Los 17 datos de intérprete se limitan a su debut registrado en characters.json.

## Fichas y preguntas añadidas · 13 de diciembre de 2026

- Kate Bishop: [Marvel Studios' Hawkeye en Disney Press](https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/), para su vínculo con Clint Barton y su destreza como arquera.
- Kamala Khan / Ms. Marvel: [ficha oficial de Marvel](https://www.marvel.com/tv-shows/ms-marvel/1), para identidad, serie, actriz, admiración por Captain Marvel y habilidades descritas en la ficha.
- Steven Grant / Moon Knight: [ficha oficial de Marvel](https://www.marvel.com/tv-shows/moon-knight/1), para la relación de Steven Grant con Marc Spector y la serie.
- Las nuevas preguntas de Quiz se redactaron para este proyecto y enlazan directamente la fuente de su dato. En las fichas del catálogo, especie y afiliaciones no verificadas quedan vacías.
