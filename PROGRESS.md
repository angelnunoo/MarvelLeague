# Progreso

## 13 de diciembre de 2026 · revisión Guesser, Emoji, Quiz y perfil

- Fallo reproducido en Perfil: el formulario no exponía el nombre de usuario y guardaba solo mediante `ml_update_profile`, aunque la migración existente proporciona `ml_save_profile` para validar unicidad y cambiarlo. El formulario ahora usa esa RPC, valida el formato en cliente y muestra el error de usuario/biografía sin desmontar los demás valores. PostgreSQL local probó cambio de nombre, nombre duplicado y conservación del nombre previo al rechazo. Las antiguas fichas de jugadores siguen recibiendo un perfil mediante la función idempotente y el trigger ya presentes en `202612130027_social.sql`.
- Guesser ahora etiqueta campos vacíos como dato desconocido, nunca como coincidencia o diferencia. Emoji usa opciones en Fácil/Media y escritura en Difícil/Experto. Se corrigió el test E2E que todavía requería el interruptor de escritura anterior.
- Catálogo: 17 → 20 personajes únicos; variantes explícitas 0 → 0; 38 películas y 30 series antes y después. Se agregaron Kate Bishop, Ms. Marvel/Kamala Khan y Moon Knight con IDs estables, fuente oficial y campos sin verificar vacíos. Los tres están disponibles en Guesser y Emoji según dificultad; Quiz incorpora dos hechos narrativos nuevos y el reparto generado añade hasta tres hechos asociados. No se modificaron obras ni migraciones.
- Fuentes nuevas: Marvel.com, fichas oficiales de [Ms. Marvel](https://www.marvel.com/tv-shows/ms-marvel/1) y [Moon Knight](https://www.marvel.com/tv-shows/moon-knight/1), y Disney Press para [Hawkeye](https://thewaltdisneycompany.com/news/bringing-christmas-to-life-in-marvel-studios-hawkeye/). Las preguntas y pistas son redacción original y cada entrada lleva su fuente.
- `npm run test:variety`: simulación de 365 días, cuatro dificultades y cuatro modos compartidos; cero partidas incompletas. Métricas actualizadas en [VARIETY.md](VARIETY.md), con desglose por modalidad y tipo de hecho. Las pruebas unitarias adicionales comprueban las nuevas fichas, alias, cinco rondas de Emoji y diez preguntas de Quiz.
- Validación final local: lint, TypeScript, build, Vitest (10), PostgreSQL/PGlite (38 aserciones pgTAP) y Playwright (68/68, un worker; desktop y móvil) correctos. Playwright usó una vista previa local en 4175 porque 4174 ya estaba ocupado. El recorrido a 320 px pasó para la comparación de Guesser y el catálogo.
- Supabase remoto no verificado ni modificado: falta `.env.supabase.local` con `MARVELLEAGUE_DB_URL`; no se aplicó ninguna migración. No hay prueba real de propietario/amigo/tercero, persistencia entre sesiones, bloqueo/privacidad remota, imágenes subidas ni sincronización en otro dispositivo. Para repetir: `npm run check:supabase` y `npm run test:auth` después de configurar las variables locales indicadas por esos scripts; no copiar sus valores a los logs.
- Rutas locales: `/#juego/guesser`, `/#juego/emoji`, `/#juego/quiz` y, con sesión, `/#cuenta` para editar perfil. La app no se desplegó. El commit local `Sync current MarvelLeague implementation` parte del `main` remoto. El push a `angelnunoo/marvel_league` fue rechazado con HTTP 403: la credencial Git activa es `angelescoks22-boop` y no tiene permiso de escritura. El remoto permanece sin cambios; para completar la subida, autenticar GitHub con una cuenta autorizada y ejecutar `git push origin main`.

## 13 de diciembre de 2026 · revisión de jugabilidad y contenido

Carpeta abierta: `C:\Users\Usuario\Downloads\marvel_league-main`. Sin .git, por lo que no se pudo comprobar el historial. No se encontró otra copia en las ubicaciones accesibles revisadas. Node 24.13.0. Sin despliegues ni escrituras remotas.

### Conexión y migraciones

- Se recuperaron los parámetros públicos del proyecto esperado a partir de la plantilla original. Quedaron en `.env.local`, ignorado por Git. Las dos plantillas .env.example y .env.supabase.example están vacías de credenciales. Auth respondió HTTP 200 con registro y correo habilitados, confirmación obligatoria y Google deshabilitado. La raíz REST anónima respondió 401. No se confirmó el esquema remoto.
- Falta `C:\Users\Usuario\Downloads\marvel_league-main\.env.supabase.local` con MARVELLEAGUE_DB_URL vigente. La operación test:auth usa además MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY para crear y retirar tres cuentas temporales de desarrollo. Ni el frontend ni el migrador la necesitan. No se ensayó la entrega de correo, OAuth, MFA físico, sesiones reales, Realtime ni Cron.
- Cero migraciones remotas aplicadas en esta revisión. Las versiones 202612130023_challenges.sql, 202612130024_story_bank.sql, 202612130025_archive.sql y 202612130026_summary.sql se probaron en PGlite. Falta comparar las cuatro con el historial real. La versión 26 corrige el resumen mensual para sumar Quiz, los demás modos y Guesser. La prueba comprobó 2.000 tras Quiz y Emoji y 2.880 tras Guesser, con el mismo resultado en Inicio y clasificación de amigos. La versión 24 añade una tabla privada con 24 fichas y proyecta solo enunciado, opciones y respuesta interna para Survival y Speedrun. Añade tres preguntas de equipos a Emoji. La importación se ejecutó dos veces en local sin duplicar registros. No reescribe retos existentes.
- El migrador comprueba destino, tablas e historial para desafíos, metadatos de preguntas y función del archivo. La migración 26 reemplaza una función existente. El migrador admite `npm run check:supabase -- --rehearse-upgrade` con reversión y pgTAP antes de la actualización persistente. El ensayo remoto se detuvo antes de conectar por falta de la URI. test:auth se detuvo antes de crear usuarios. Las migraciones anteriores a la 23 se mantienen.

### Disponibilidad por juego

Las rutas apuntan al servidor de vista previa local. Diario y archivo se abren desde [#diario](http://localhost:4174/#diario) con una cuenta invitada. Los 15 diarios identificados están en el código. Ninguno se ha podido confirmar en el servidor hoy. La columna de pruebas distingue las prácticas de navegador de las pruebas de PostgreSQL.

| Juego | Entrada | Modalidades en código | Prueba local | Diario en Supabase |
|---|---|---|---|---|
| Guesser | [#juego/guesser](http://localhost:4174/#juego/guesser) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Grid | [#juego/grid](http://localhost:4174/#juego/grid) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Frames | [#juegos](http://localhost:4174/#juegos) | Sin material | Tarjeta y filtro | Sin generador |
| Connections | [#juego/connections](http://localhost:4174/#juego/connections) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Timeline | [#juego/timeline](http://localhost:4174/#juego/timeline) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Impostor | [#juego/impostor](http://localhost:4174/#juego/impostor) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Quotes | [#juego/quotes](http://localhost:4174/#juego/quotes) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Quiz | [#juego/quiz](http://localhost:4174/#juego/quiz) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Higher or Lower | [#juego/higher-lower](http://localhost:4174/#juego/higher-lower) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Wordle | [#juego/wordle](http://localhost:4174/#juego/wordle) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Cast | [#juego/cast](http://localhost:4174/#juego/cast) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Survival | [#juego/survival](http://localhost:4174/#juego/survival) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Speedrun | [#juego/speedrun](http://localhost:4174/#juego/speedrun) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Missing Hero | [#juego/missing-hero](http://localhost:4174/#juego/missing-hero) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Movie Link | [#juego/movie-link](http://localhost:4174/#juego/movie-link) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Endgame | [#juego/endgame](http://localhost:4174/#juego/endgame) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Who Am I? | [#juego/who-am-i](http://localhost:4174/#juego/who-am-i) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Verdadero o falso | [#juego/true-false](http://localhost:4174/#juego/true-false) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Last Standing | [#juego/last-standing](http://localhost:4174/#juego/last-standing) | Sala privada | Partida en dos navegadores con PGlite | Sin generador |
| Boss Battle | [#juego/boss-battle](http://localhost:4174/#juego/boss-battle) | Sala privada | Partida en dos navegadores con PGlite | Sin generador |
| Draft | [#juego/draft](http://localhost:4174/#juego/draft) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Locations | [#juego/locations](http://localhost:4174/#juego/locations) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Memory | [#juego/memory](http://localhost:4174/#juego/memory) | Práctica | Partida completa en ambos tamaños | Sin generador |
| Post-Credits | [#juego/post-credits](http://localhost:4174/#juego/post-credits) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |
| Emoji | [#juego/emoji](http://localhost:4174/#juego/emoji) | Práctica, diario y archivo | Práctica y diario local completos en ambos tamaños | Implementado, sin confirmar |

### Variedad y pruebas

- ESLint, TypeScript, build y las 9 pruebas Vitest pasaron. Playwright pasó 66 casos en la compilación final, ejecutados en dos lotes. Se completaron 64 pruebas de invitado y 2 recorridos integrados, uno de escritorio y otro móvil a 320 px. Tras reproducir que el campo del archivo interceptaba el toque en Usar pista, se retiró el formulario de fecha durante la partida y se verificó la interacción sin forzar clics. Chromium informó cero errores de instalabilidad. La caché del service worker solo contenía /offline.html y /mark.svg.
- La migración 25 añade el archivo de Guesser y elimina las soluciones de la antigua lectura del archivo de preguntas. PostgreSQL local probó fechas pasadas, rechazo de hoy, pistas, reenvíos y la validación de cada opción en diez preguntas de archivo. No escribe intentos ni reparte XP.

- [Medición por juego, dificultad y tipo](VARIETY.md). El banco de práctica de Quiz, Survival, Speedrun y Verdadero o falso pasa de 23 hechos de fase a 164 hechos compartidos. Hay 24 de narrativa, 17 de reparto, 37 de fase, 65 de fecha y 21 de orden relativo. La dificultad prioriza niveles editoriales y admite reservas. El filtro requiere las dos obras en una comparación. Se reutilizan las fuentes del catálogo. No hay una segunda revisión externa de todos los datos heredados.
- `npm run test:variety` genera 5.840 partidas completas con 365 semillas diarias por modo y dificultad. 103.660 rondas, cero partidas incompletas, una pregunta repetida dentro de las últimas 46 y cero coincidencias entre días consecutivos del mismo modo. Se miden identificadores de hechos. No es una medición de similitud semántica entre todos los juegos. Emoji pasa de 16 a 20 combinaciones. Guesser conserva 17 fichas y amplía alias.
- PGlite ejecutó la integración con tres perfiles simulados, dos duelos de cinco rondas, reenvíos, reconexión por estado, abandono, caducidad, bloqueo y aislamiento. 38 comprobaciones pgTAP pasaron, excluidas dos específicas de pg_cron. Se simularon también 365 días de Quiz y de cada uno de los 13 modos de preguntas más 368 fechas de Guesser.
- Se corrigió el registro de un personaje distinto al repetir un alias, el desbordamiento de la comparación móvil y la pérdida de intentos y pistas al recargar la práctica. La primera política de selección dejó 2.895 partidas incompletas. Se amplió el banco y se admitió un segundo dato por obra si hace falta. Se actualizó el caso de prueba de Guardianes para incluir la nueva categoría de equipos.
- Recorrido privado pendiente de validar en vivo: [cuenta](http://localhost:4174/#cuenta), [amigos](http://localhost:4174/#amigos), perfil de amistad, Desafiar, aceptación, [salas](http://localhost:4174/#salas), resultado y revancha. [Clasificación](http://localhost:4174/#clasificacion) y [administración](http://localhost:4174/#admin) dependen de permisos.
- Pendientes: seis fotogramas autorizados por partida de Frames, variantes, filtro universal de spoilers, diez diarios restantes, clasificación ELO, privacidad por campo, protectores de racha, mejoras de torneos, recompensas y administración. No se ha certificado la instalación en un dispositivo real ni el rediseño completo de las vistas autenticadas.

### Integración de navegador con PostgreSQL

- El esquema local ahora incluye también la migración 16 de clasificaciones. La prueba anterior omitía esta versión y comprobaba solo los puntos de Quiz. Se mantiene la exclusión de los tres scripts que dependen de pg_cron.
- Tres contextos independientes de Chromium en cada tamaño. Las identidades de Auth y el transporte se simulan en el proceso de pruebas, sin servicio remoto. Las solicitudes se ejecutan como authenticated con una identidad por transacción y PostgreSQL real en WebAssembly. Se comprueban activación por código de invitación, elección de nombre, amistad, aceptación de desafíos, dos duelos de cinco rondas, reanudación, rechazo del tercero, marcador oculto, bloqueo y partidas completas de Last Standing y Boss Battle. No se simula la entrega de Realtime. Las 15 modalidades diarias se abrieron desde el selector y llegaron al resultado, con recarga adicional del Quiz diario. El archivo de Guesser se probó con una fecha histórica.
- La vista previa se ejecutó en http://localhost:4174. La PWA se comprobó en Chromium sin instalación en el sistema operativo.

### Historial de revisiones locales

Los apartados siguientes son informes anteriores. Las referencias a configuración, credenciales y pendientes reflejan el estado de cada revisión.


## 13 de diciembre de 2026 · revisión local con Node 24.13.0

- Esta copia carece de .git y de configuración de conexión. No se ha publicado ni modificado Supabase. Las 22 migraciones anteriores se conservan. La migración 202612130023_challenges.sql está pendiente de contrastar con el historial remoto y aplicar en desarrollo.
- Las 22 prácticas llegaron al resultado en Chromium de escritorio y móvil. Playwright pasó 54 casos, incluidos Grid con nueve personajes distintos, Guesser a 320 px, Emoji, navegación y PWA sin conexión. Se reutilizó el servidor local de Vite en el puerto 4174. Last Standing y Boss Battle requieren sesión y sala. Frames sigue pendiente de seis imágenes autorizadas por partida.
- Catálogo ordenado por tipo, acceso a la última práctica, guía de registro, clasificación de amistades por defecto, controles de administración según la respuesta del servidor con MFA. Google se muestra al configurar VITE_GOOGLE_ENABLED=true con el proveedor habilitado.
- Desafiar desde Amigos y Perfil. Inicio muestra pendientes y partidas en curso. Amigos permite consultar resultados. En directo ambos se preparan y quien aceptó inicia el duelo. El asíncrono comienza al aceptar y avanza por rondas compartidas. Se ocultan aciertos hasta el cierre. Comparación de aciertos, intentos, tiempo y puntos de temporada. Los duelos amistosos otorgan cero puntos de temporada y no cambian ELO.
- ESLint, TypeScript estricto, Vitest (6 pruebas) y PostgreSQL local PGlite correctos. La integración usa tres identidades simuladas. Comprueba invitación, expiración, rechazo, reintentos, directo y asíncrono de cinco rondas, recuperación de estado, acceso ajeno, revancha, abandono, RLS, MFA y puntuación. Simula 365 días de Quiz y de los 13 modos de preguntas y 368 fechas de Guesser.
- check:supabase y test:auth bloqueados. Faltan MARVELLEAGUE_DB_URL y MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY en .env.supabase.local y VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY en .env.local. No se han comprobado correo, OAuth, MFA físico, Cron, Realtime ni tres sesiones reales en esta revisión.
- Faltan la validación del recorrido social completo en navegador conectado, el rediseño integral, la privacidad por campo, el historial agregado por rival y las tareas de competición indicadas más abajo. El informe del 11 de diciembre es histórico.

## Informe anterior

Estado al 11 de diciembre de 2026. Se continuó el proyecto existente. Las migraciones aditivas se aplicaron en Supabase de desarrollo. La aplicación sigue sin publicarse.

| Criterio | Resultado |
| --- | --- |
| Minijuegos disponibles | 24 de 25 (96 %), con 22 en práctica y Last Standing y Boss Battle en salas privadas |
| Minijuegos con diario competitivo | 15 de 25 (60 %) |
| Ventana inicial de publicación | Hoy y siete días adicionales, en Europe/Madrid |
| Catálogo relacional | 38 películas, 30 series y 17 perfiles de personaje |
| Aplicación publicada | 0 despliegues |

## Jugabilidad

- Guesser en práctica y diario. Admite alias e intentos sin un tope fijo, retiene el historial y distingue coincidencias exactas, parciales y errores. La fase y el año muestran la dirección del valor buscado. Las pistas y fallos reducen la puntuación.
- Emoji cubre personajes, películas, series y acontecimientos. En práctica admite selección o escritura, alias y pistas. El diario competitivo usa selección múltiple.
- Nuevas prácticas de Grid, Quotes, Cast, Missing Hero, Movie Link, Endgame, Who Am I?, Draft, Locations y Post-Credits. Se conservaron los diez juegos iniciales.
- Cuatro dificultades en los nuevos juegos de práctica. Todas las personas juegan el mismo contenido en cada diario competitivo.
- Filtro local de obras vistas para Guesser y Emoji en práctica. La partida se oculta si hay poco contenido compatible. Las demás modalidades aún requieren cobertura de spoilers.
- CSS mejorado para minijuegos y perfiles. Incluye indicadores legibles además del color, historial de Guesser con desplazamiento horizontal, progreso, portadas y métricas adaptables.

## Desarrollo en Supabase

- Supabase PostgreSQL 17.12 verificado con TLS. Se aplicaron las cinco migraciones originales y las ampliaciones de catálogo, perfiles, diarios, salas, chat, administración, recompensas, alianzas y torneos.
- El Quiz original, el banco de 13 modalidades de respuesta y Guesser tienen tres trabajos de Cron. Cada consulta de juego selecciona la fecha local. Los nuevos diarios de respuesta guardan instantáneas inmutables, pruebas de validez, variantes de reserva y resultados de cada ejecución.
- Salas privadas con duelo, equipos, eliminación y cooperación, opción asíncrona, tiempo en servidor, recuperación de estado, abandono, revancha y cambios por Realtime. Las partidas se resuelven sin afectar la clasificación mensual.
- Perfiles privados por defecto, estadísticas por juego, puntos mensuales globales y entre amistades, XP creciente, rachas y cuatro logros con misiones diarias y semanales. La concesión utiliza una clave única por jugador y recompensa.
- Chat privado y de alianza, mensajes pendientes, Realtime y reportes de mensajes privados. Las alianzas usan invitaciones, miembros limitados a ocho alianzas por jugador, edición, roles, propiedad y clasificación interna.
- Guerras con propuesta y aceptación por la alianza rival, duración de uno a siete días, plantilla congelada al aceptar y promedio de puntos por participante. Los torneos tienen hasta 32 jugadores, pases automáticos, cuadros privados y duelos al mejor de uno, tres o cinco.
- Panel MFA para resumen, bloqueo de jugadores, nuevos ítems del banco, reintentos, reportes, auditoría y exportación. La única cuenta administradora está vinculada. El último diagnóstico aún indicó que falta verificar TOTP con el nuevo autenticador.

## Verificación

- ESLint, TypeScript, build de producción, seis pruebas Vitest y 16 pruebas Playwright aprobadas en Chromium móvil y escritorio.
- PostgreSQL local probó 365 días del Quiz y de cada uno de los 13 generadores de preguntas, más 368 fechas de Guesser con separación de 14 días. Probó invitaciones, privacidad, reenvíos, puntuación, un duelo completo, reconexión por estado, revancha, chat, reportes, límite de alianzas, guerra, abandono en torneos y recompensas idempotentes.
- Las 22 migraciones quedan aplicadas en desarrollo. La suite final pasó 33 pruebas pgTAP sobre Supabase real, incluidas reglas de acceso, Cron y validación de instantáneas. La consulta del historial confirmó que el trabajo original de Quiz terminó con éxito. Los trabajos nuevos de modos y Guesser estaban activos y con contenido generado, a la espera de su primera ejecución en el historial.
- Se corrigió el ensayo pgTAP para utilizar un único plan al combinar suites. La transacción del intento que falló se revirtió antes de repetirla.
- La prueba preparada para abrir tres sesiones reales de Supabase Auth se detiene antes de crear usuarios si falta `MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY`. El endpoint público de Auth confirmó registro por correo habilitado con confirmación y Google OAuth desactivado. Siguen sin verificarse el correo transaccional de extremo a extremo, la entrega Realtime entre tres cuentas reales y MFA de la cuenta administradora con su dispositivo.

## Pendiente

- Frames requiere seis imágenes autorizadas por partida. Quedan diez diarios por implementar: Grid, Frames, Connections, Timeline, Wordle, Who Am I?, Last Standing, Boss Battle, Draft y Memory.
- Catálogo de personajes y variantes incompleto. Faltan ampliar relaciones, episodios, acontecimientos, localizaciones y escenas poscréditos, más importación periódica y revisión editorial.
- Cuatro dificultades, filtro de spoilers y archivo pendientes en parte del catálogo. El archivo actual cubre Quiz y los 13 modos de respuesta. Falta archivo de Guesser.
- ELO, protectores de racha, recompensas de temporada, premios de guerras, torneos con modalidades distintas al duelo, evento semanal Endgame, reglas de guerra con confirmación individual y palmarés ampliado.
- Panel administrativo integral, Edge Functions, auditoría integral de rendimiento y seguridad, instalación real de PWA y verificación del entorno de producción.

