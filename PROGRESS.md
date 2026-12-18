# Progreso

## Alta con invitación y perfiles personalizables · 14 de diciembre de 2026

| Ruta | Cambios locales |
| --- | --- |
| `/#cuenta` → Crear cuenta | Antes de registrar, el formulario comprueba que la invitación está vigente. Una sesión inmediata completa el alta mediante la invitación de un solo uso y abre el editor del perfil. Las cuentas antiguas solo requieren intervención individual si Auth sigue devolviendo `email_not_confirmed`. |
| `/#cuenta` → Editar perfil | Nombre visible, @usuario, biografía, avatar y portada, acento, personaje, película, serie y hasta cinco minijuegos favoritos. Vista previa al editar, retirada de imágenes o de la portada y confirmación de guardado desde PostgreSQL. Admite JPEG, PNG y WebP de hasta 5 MB y crea una copia JPEG optimizada sin metadatos de origen. |
| `/#cuenta` o `/#perfil/<usuario>` | Resumen con racha, récords y actividad de diarios confirmados, Estadísticas con desglose por juego y balance de duelos, y Logros con título, marco y hasta tres insignias desbloqueadas. Los datos se consultan al abrir el perfil después de jugar. |

- La migración aditiva `202612140028_profile_customization.sql` asocia preferencias al UUID existente, mantiene la unicidad del @usuario sin distinguir mayúsculas y verifica permisos, formatos, límites y recompensas en el servidor. La visibilidad para amistades se puede controlar por actividad, estadísticas e historial de duelos. Un tercero y un usuario bloqueado quedan fuera del perfil. El correo permanece en Auth.
- Pasaron ESLint, TypeScript, build, 6 pruebas de Vitest y 30 de Playwright. Chromium de escritorio y móvil a 320 px verificó con Auth simulado el registro, el editor al activar la invitación, la subida de un avatar, la recuperación del formulario tras un nombre duplicado, el guardado y la recarga. PostgreSQL local probó tres identidades, el bloqueo, la visibilidad por sección, los límites del perfil, las recompensas y la conservación de XP e historial tras cambiar el @usuario. También verificó que comprobar una invitación no la consume y que el alta la consume una sola vez.
- En Supabase real, la consulta pública a los ajustes de desarrollo devolvió `mailer_autoconfirm=false`. Falta desactivar **Confirm email** en **Authentication → Sign In / Providers → Email** y aplicar las migraciones 023 a 028. El entorno local carece de acceso de administración de Auth y de `MARVELLEAGUE_DB_URL`. Quedan pendientes el alta real sin confirmación, el acceso a cuentas de prueba antiguas autorizadas y el recorrido autenticado con propietario, amigo y tercero. No se modificaron cuentas antiguas en bloque.
- La recuperación sigue usando correo y distingue un fallo de la solicitud. La recepción real de mensajes de recuperación sigue sin verificar. La aplicación permanece sin publicar.

## Inicio de sesión en Supabase de desarrollo · 14 de diciembre de 2026

| Comprobación | Resultado |
| --- | --- |
| Inicio de sesión real | Edge en `http://localhost:4174/#cuenta` envió la prueba al mismo proyecto de `.env.local` y del panel, `csjbbcyxvixshzfssprl`. Entre las 12:03:53 y las 12:04:17 de Madrid, los intentos del usuario devolvieron HTTP 400 con `invalid_credentials`, antes de emitir sesión. El control negativo también devolvió ese código y la compilación local mostró el mensaje en español con cabecera «Invitado». El endpoint público confirmó que la verificación de correo está activa. Queda pendiente comprobar el estado de ese usuario en Auth → Users y realizar un inicio con credenciales válidas. |
| Carga y persistencia del perfil | Playwright comprobó en escritorio y móvil la sesión al recargar y los reintentos ante errores de `ml_player_summary` y `ml_profile`. Durante el error del perfil se conserva la sesión y aparece «Reintentar». La carga y persistencia con una cuenta real quedan pendientes. |
| Entrega real del correo | A las 12:00:16 de Madrid, Auth devolvió HTTP 200 al registro hecho en Edge. Sigue pendiente comprobar la confirmación de esa cuenta, observar un reenvío en los registros de Auth y del proveedor SMTP, y confirmar recepción y recuperación en el buzón. |

- No hay credenciales de administración de Supabase, PostgreSQL o SMTP disponibles en la configuración local. La prueba administrativa se detuvo antes de crear usuarios. Para avanzar, usa una cuenta de prueba confirmada del mismo proyecto o crea una separada en [Auth → Users](https://supabase.com/dashboard/project/csjbbcyxvixshzfssprl/auth/users) con la confirmación automática aplicada solo a esa cuenta.
- Si Auth inicia sesión y la cuenta aún no pertenece a la liga, «Activar invitación» completa el alta mediante `ml_join` con un código válido. Un administrador existente puede emitir el código desde «Mi cuenta» tras verificar su MFA. Si ya existe el jugador, el perfil puede cargarse con valores por defecto antes de guardar sus preferencias. El trabajo no incluyó reparaciones directas de datos ni cambios de permisos en Supabase.
- Pasaron ESLint, TypeScript, build, 6 pruebas de Vitest, la integración PostgreSQL local y 30 pruebas de Playwright. PostgreSQL comprobó el alta con una invitación de un solo uso, la consulta del perfil y los permisos. La aplicación sigue sin publicarse.

## Confirmación y recuperación por correo · 14 de diciembre de 2026

- En `http://localhost:4174/#cuenta`, el registro en una ventana de prueba de Edge llegó a Supabase de desarrollo y obtuvo HTTP 200. La observación registró únicamente operación, estado y código de error. Quedan pendientes el reenvío real, la recepción en buzón externo, la confirmación y la recuperación reales.
- El estado de la petición de registro está comprobado. Sigue sin localizarse el fallo de entrega porque faltan los registros privados de Auth o del proveedor. La configuración local disponible contiene las variables públicas de Vite y carece de credenciales de administración y SMTP. El [apartado de configuración externa](DATABASE.md#configuración-externa) indica los campos de SMTP, las URL locales y cómo verificar la recepción.
- Confirmación y recuperación vuelven a `/#cuenta` después de que Auth procese el enlace. La aplicación limpia los parámetros del callback, mantiene el formulario de recuperación al recargar si la sesión sigue siendo la misma y muestra en español los enlaces caducados. Registro, reenvío y recuperación aplican una espera local y mensajes neutrales. Los diagnósticos de desarrollo contienen únicamente la operación, el estado disponible y el código de error validado.
- Pasaron ESLint, TypeScript, build y las 28 pruebas de Playwright en Chromium móvil y escritorio. Con Auth simulado se verificó el reenvío y su espera tras recargar, la confirmación, el rechazo de un código sin intercambiar aunque ya exista sesión, la caducidad y la recuperación en la misma pestaña, incluido el acceso posterior con la contraseña nueva.

## Juegos y grupo privado · 14 de diciembre de 2026

| Ruta | Cambios locales |
| --- | --- |
| `/#cuenta` | Se conservó el arreglo de sesión y el `.env.local`. Se abrió el formulario en el navegador para la cuenta de prueba confirmada. |
| `/#amigos` | Búsqueda, solicitudes pendientes primero, bloqueo y fichas con nivel, avatar y puesto cuando la amistad comparte el perfil. Accesos a perfil, comparación, reto y chat. |
| `/#amigos/retos` · `/#retar/<usuario>` | Invitaciones privadas recibidas, enviadas, activas y terminadas. Duelo de dos, Last Standing y Boss Battle para hasta tres en el formulario de invitación, en directo o asíncrono. Notificaciones agrupadas y enlaces a resultados. |
| `/#amigos/ranking` · `/#comparar/<usuario>` | Ranking del mes actual o anterior con filtro por minijuego, posición compartida en empates y distancia al puesto anterior. Historial privado de duelos mixtos de Endgame. |
| `/#amigos/esta-semana` | Podio provisional o histórico, cara a cara de duelos completos, destacados de Quiz y Guesser, invitaciones recibidas y turnos propios. |
| `/#juego/guesser` · `/#juego/emoji` · `/#juego/quiz` | Guesser distingue datos sin ficha y permite terminar. Emoji incluye equipos, cuatro opciones, pistas y resumen de cinco rondas. Quiz narrativo con diez preguntas, cuatro opciones, explicaciones al final y filtro por obras vistas. |
| `/#diario` | Rendición de Guesser sin puntos y reportes enlazados a juego, fecha, versión y ronda. El Quiz narrativo se publica para fechas nuevas, preservando las instantáneas existentes. |

- El podio usa el primer intento competitivo confirmado del diario común. El servidor calcula semanas de lunes a domingo en Europe/Madrid y consulta los cierres sin escribirlos, de modo que repetir la consulta no duplica datos. Las prácticas, las repeticiones y los duelos amistosos quedan fuera del podio. El cara a cara exige cinco respuestas de ambos participantes y separa el empate de las victorias. Los duelos anteriores a la captura de la hora de cierre no se asignan a una semana histórica.
- Guesser usó 17 personajes en 368 fechas, con una separación mínima de 17 días en la simulación del generador nuevo. La ventana anterior era de 14 días. El catálogo actual impide garantizar 30 días. En 365 fechas, el Quiz de fases produjo 365 conjuntos y el Quiz narrativo produjo 357 conjuntos sin contar el orden, con 365 secuencias distintas. El banco narrativo contiene 16 preguntas.
- Emoji se simuló en 365 semillas por dificultad. Los días con una obra repetida bajaron de 95, 55, 217 y 170 a cero en fácil, media, difícil y experto. Los conjuntos distintos sin contar el orden pasaron de 118 a 95, de 294 a 306, de 260 a 249 y de 21 a 60 respectivamente.
- Con Node 24 pasaron ESLint, TypeScript, build, 6 pruebas de Vitest y 20 de Playwright. Chromium completó los tres juegos de práctica en escritorio y a 320 px en móvil. Con Supabase simulado verificó acceso, error y reintento de perfil, edición, guardado, persistencia al recargar, cierre de sesión y las vistas semanales con actividad y sin resultados.
- PostgreSQL local probó las migraciones 023 a 027, corte semanal de Madrid en invierno y verano, consulta repetida, empate mensual, bloqueo, reporte idempotente, rendición y conservación de instantáneas de Quiz. Con tres identidades locales se completó una sala asíncrona de Boss Battle. Se verificaron la lista de pendientes, la aceptación repetida y el rechazo de invitaciones y del acceso a la sala para una identidad bloqueada. El cara a cara se comprobó con un duelo completo, separado de los puntos del podio.
- Contra Supabase real se volvió a comprobar `/auth/v1/settings`, con HTTP 200. Sigue pendiente introducir una cuenta confirmada con invitación activada en `http://localhost:4174/#cuenta` para ejecutar inicio de sesión, recarga, edición y guardado, y cierre. Escribe las credenciales únicamente en el formulario. La prueba remota de tres cuentas necesita `MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY` para crear y retirar cuentas confirmadas, y `MARVELLEAGUE_DB_URL` para preparar invitaciones temporales y comprobar resultados privados en PostgreSQL. Ninguna de las dos variables está en el archivo privado local.
- Las migraciones aditivas 023 a 027 están preparadas para desarrollo. Siguen pendientes de aplicar en Supabase remoto por falta de una URI PostgreSQL válida. La aplicación sigue sin publicarse.
- Quedan pendientes los conjuntos competitivos sin spoilers, Emoji diario por dificultad con respuestas escritas y pistas, las explicaciones competitivas tras el período de reserva, elegir juego y dificultad al retar, ELO y ampliar los atributos verificados de Guesser.

## Acceso a Mi cuenta · 14 de diciembre de 2026

- Se añadió «Reenviar confirmación» en `/#cuenta` y mensajes para dirección no autorizada, límite de envíos y correo pendiente de confirmar. Pasaron ESLint, TypeScript, build y seis pruebas de cuenta en Chromium con Supabase simulado. La entrega de un correo real sigue pendiente de verificar en el panel o en el proveedor SMTP.
- Ruta de prueba `/#cuenta`. La raíz de Vite ya tenía `.env.local` con los mismos valores públicos que `.env.supabase.local/.env.supabase.local`. El cliente usa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. El endpoint público de configuración de Supabase Auth respondió HTTP 200.
- Al entrar con sesión, «Mi cuenta» espera el resumen del jugador. Si falla la consulta, muestra el error y permite reintentar o cerrar sesión. El formulario de invitación aparece cuando la consulta termina sin perfil.
- ESLint, TypeScript, build, seis pruebas de Vitest y la integración PostgreSQL local pasaron con Node 24. Chromium mostró el formulario a 320 px en los perfiles de escritorio y móvil. Con respuestas simuladas de Supabase, ambos perfiles de Chromium comprobaron inicio de sesión, error y reintento del perfil, persistencia al recargar y cierre de sesión.
- Sigue pendiente verificar el recorrido con una cuenta de prueba confirmada. La prueba remota de tres cuentas requiere `MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY` y `MARVELLEAGUE_DB_URL` en la configuración privada local. La aplicación sigue sin publicarse.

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


## Publicación en Vercel · 17 de diciembre de 2026

- Con Node 24 pasaron ESLint, TypeScript, 6 pruebas de Vitest, la integración PostgreSQL local, el build y 30 pruebas de Playwright.
- Publicada en https://marvelleague-app.vercel.app (proyecto `marvelleague-app`, despliegue automático desde `main` de `angelnunoo/MarvelLeague`). `vercel.json` replica las cabeceras de `netlify.toml`.
- En la web publicada, Chromium de escritorio y móvil registró el service worker, mostró el formulario de cuenta sin errores de consola ni desbordamiento y abrió la página sin conexión. No se probó la instalación en un dispositivo real.
- Supabase remoto: las funciones `ml_check_registration_invite`, `ml_save_profile` y `ml_social_board` no existen (PGRST202). Hasta aplicar las migraciones 023 a 028 no se pueden crear cuentas nuevas ni guardar perfiles. No se aplicaron por falta de `MARVELLEAGUE_DB_URL`.
- Pendiente en Supabase Auth: añadir la URL publicada a Site URL y Redirect URLs, y desactivar la confirmación por correo (`mailer_autoconfirm` sigue en `false`). El botón «Continuar con Google» aparece aunque el proveedor está desactivado.
- El proyecto Vercel `marvel_league` (https://marvelleague.vercel.app) no se modificó. Despliega otro repositorio, `angelnunoo/marvel_league`, con una versión del 13 de diciembre que incluye archivos y migraciones (`202612130023` a `027`) ausentes en este.

## Unión de los dos repositorios · 17 de diciembre de 2026

Rama `unir-codigos`: une `angelnunoo/marvel_league` (13 de diciembre) con este repositorio sobre su base común del 11 de diciembre.

- Recuperado del otro repositorio: banco compartido de práctica para Quiz, Survival, Speedrun y Verdadero o falso, fichas y alias nuevos, práctica de invitado que sobrevive a una recarga, récords locales, archivo de Guesser, corrección de respuestas del archivo en servidor, resumen mensual de todos los modos, orden del catálogo, «Volver a» el último juego, estilos y Google oculto salvo `VITE_GOOGLE_ENABLED=true`.
- Descartado: el segundo sistema de duelos y panel social (`202612130023` y `027`, `ml_challenge`, `ml_circle`, `ml_duel_feed`, `e2e/connected.spec.ts`). Se conserva el de `202612140023` a `028`. Siguen disponibles en el repositorio original.
- Migraciones renumeradas, nunca aplicadas en remoto: `202612170029_story_bank`, `030_archive` y `031_summary`. Pendientes en Supabase: 023 a 031.
- Las entradas fechadas en DECISIONS.md y TESTING.md procedentes del 13 de diciembre mencionan el sistema descartado y sus pruebas.
- Con Node 24: ESLint, TypeScript, build, 7 pruebas Vitest, integración PostgreSQL local (incluye 029 a 031) y 68 pruebas Playwright. Supabase real sin cambios.
- Ensayo antes de aplicar: `npm run check:supabase -- --rehearse-upgrade`. Aplicación: `npm run check:supabase -- --upgrade`.

## Ampliación de contenido y diseño · 17 de diciembre de 2026

Rama local `contenido-y-diseno`, sin publicar ni subir. Supabase remoto sin cambios.

- Catálogo: de 20 a 81 personajes (héroes, villanos y antihéroes), 107 preguntas narrativas nuevas, 30 acertijos de Emoji (28 activos al quitar dos nombres duplicados), 13 lugares, 12 escenas poscréditos, 12 diálogos, 8 alineaciones, 26 secuencias de sucesos, 18 grupos de Connections/Impostor y más criterios de Grid.
- Diseño: nueva hoja `src/polish.css`.
- Migración nueva `202612170032_content_expansion.sql` para los retos diarios (repetible; no cambia días ya preparados). Los personajes que debutan en series quedan solo en prácticas porque la tabla exige debut en película.

### Contenido único por juego (práctica)

Medido con `scripts/content-audit.test.mts` (1500 semillas por dificultad). «Antes» de Impostor, Timeline, Higher or Lower y Memory se calcula a partir de las 23 películas que usaban. Los niveles son editoriales.

| Juego | Antes | Después | Factor | Fácil / Media / Difícil / Experto | Personajes nuevos elegibles | Qué se cuenta |
|---|---:|---:|---:|---|---:|---|
| guesser | 20 | 81 | 4,0× | 29 / 81 / 75 / 52 | 61 |  |
| who-am-i | 20 | 81 | 4,0× | 29 / 81 / 75 / 52 | 61 |  |
| quiz | 82 | 214 | 2,6× | 89 / 166 / 180 / 125 | — |  |
| survival | 141 | 316 | 2,2× | 140 / 214 / 251 / 201 | — |  |
| speedrun | 141 | 316 | 2,2× | 140 / 214 / 251 / 201 | — |  |
| true-false | 141 | 315 | 2,2× | 122 / 207 / 223 / 198 | — |  |
| emoji | 22 | 50 | 2,3× | 26 / 42 / 42 / 24 | — |  |
| grid | 2 | 4996 | 2498,0× | 1397 / 1403 / 1401 / 1404 | 61 | combinaciones de filas y columnas |
| draft | 20 | 5186 | 259,3× | 1460 / 1456 / 1408 / 1409 | 61 | combinaciones de condiciones |
| connections | 1 | 2619 | 2619,0× | 1194 / 1193 / 1187 / 1193 | — | combinaciones de cuatro grupos |
| impostor | 23 | 1594 | 69,3× | 1575 / 1575 / 1580 / 1575 | — | antes: películas como respuesta; después: grupo y elemento intruso |
| cast | 20 | 81 | 4,0× | 29 / 81 / 75 / 52 | 61 |  |
| missing-hero | 11 | 47 | 4,3× | 47 / 47 / 47 / 47 | — |  |
| movie-link | 109 | 942 | 8,6× | 445 / 591 / 583 / 448 | 61 | parejas de fichas |
| quotes | 6 | 18 | 3,0× | 5 / 5 / 5 / 8 | — |  |
| locations | 7 | 20 | 2,9× | 5 / 6 / 5 / 9 | — |  |
| post-credits | 8 | 20 | 2,5× | 5 / 7 / 5 / 8 | — |  |
| endgame | 601 | 1322 | 2,2× | 900 / 983 / 981 / 876 | 61 | pruebas distintas |
| timeline | 23 | 152 | 6,6× | sin niveles | — | sucesos y películas ordenables |
| higher-lower | 506 | 1026 | 2,0× | sin niveles | — | comparaciones en ambos sentidos |
| memory | 23 | 98 | 4,3× | sin niveles | 61 | parejas |
| wordle | 8 | 54 | 6,8× | sin niveles | — | palabras |

### Siguen cortos o sin medir

- Frames: 0 antes y 0 después; faltan imágenes autorizadas.
- Endgame: 2,2× en muestra, pero sus cinco pruebas reutilizan contenido de otros juegos.
- Last Standing y Boss Battle: multijugador, no medidos; necesitan Supabase.
- Quotes, Locations y Post-Credits: pocas opciones por nivel (5 a 9 por partida de 5), así que se repiten pronto dentro de un mismo nivel.
- Grid y Draft: cuentan combinaciones; las condiciones base son 10 filas y 12 columnas.
- El filtro de spoilers sigue disponible solo en Guesser, Emoji y Quiz.

### Repeticiones detectadas

- Dos respuestas de Emoji duplicadas (Ant-Man y Loki como personaje y como obra): se quitó la segunda.
- Connections tenía un único tablero; ahora una prueba comprueba en 365 tableros que cada ficha pertenece a un solo grupo.
- Guesser diario: 77 personajes en 368 fechas, separación mínima de 31 días.

### Comprobaciones (Node 24)

- ESLint, TypeScript, build, 8 pruebas Vitest, 68 pruebas Playwright y `test:variety` (0 partidas incompletas).
- Integración PostgreSQL local: 365 días de Quiz, Survival, Speedrun, Emoji y Cast, sin días inválidos.
- Chromium local: tres partidas seguidas de Guesser (acierto de Ant-Man y Ghost, nuevos, escribiendo alias), tres de Emoji y tres de Quiz sin errores de página; a 320 px sin desbordamiento en Grid, Connections, Timeline y Memory.

## Rediseño visual, perfil que evoluciona y sección Hoy · 17 de diciembre de 2026

Cambios locales en la rama `contenido-y-diseno`, sin publicar.

| Ruta | Qué cambia | Cómo probarlo |
| --- | --- | --- |
| `/#inicio` | Portada con el reto destacado (rota entre Guesser, Emoji y Quiz) y «Jugar al reto de hoy»; con sesión, progreso del día, tres retos, invitaciones pendientes y acceso a Esta semana. Cada minijuego tiene icono y color. | Abrir sin sesión y con sesión, en móvil y escritorio. |
| `/#diario` («Hoy») | Retos del día con estado, progreso, puntos, cuenta atrás de Madrid y aviso si falta Guesser, Emoji o Quiz; se recarga al cambiar de día. Misiones diarias y semanales. | Abrir un reto desde su tarjeta, terminarlo y volver. |
| `/#diario/<juego>` | Abre el reto directamente. Al cerrar muestra puntos de temporada, XP y recompensas nuevas. | Terminar un Emoji y recargar: no vuelve a conceder. |
| `/#cuenta`, `/#perfil/<usuario>` | Portada coleccionable, favoritos con arte, próximo logro, cara a cara por amigo y pestaña Colección (portadas, títulos, marcos, misiones e historial). | Colección → «Usar portada» tras el primer diario. |
| `/#universo` | Nueva: búsqueda, sagas por fase, retratos, fichas y pósters, con filtro de obras vistas. | Activar el filtro sin marcar obras: no aparece ninguna ficha. |
| Guesser, Emoji, Quiz | Retrato en comparaciones y al revelar; arte de la respuesta en las explicaciones finales. | Terminar una práctica de cada uno. |

- **Imágenes:** todo es arte original generado en el navegador a partir del nombre. No se incluyen pósters ni fotografías oficiales. `src/content/art.json` (vacío) admite imágenes con licencia; si una falla queda el arte original.
- **Diarios:** el repositorio programa Quiz, Guesser y otros 13 modos (15 competitivos) con ocho días de antelación mediante `pg_cron`, con control de repeticiones. No se ha verificado cuáles están activos en el Supabase remoto.
- **Recompensas (solo cosméticas):** ocho hitos con insignia, título, marco y portada (primer diario, 10/10 en Quiz, cinco Guesser, primer duelo, racha de siete, cien aciertos, 1350 XP, diez misiones) y misiones rotativas diarias y semanales. PostgreSQL las concede una sola vez (`202612170033_progression.sql`). La única misión con amigos es el duelo semanal; siempre hay misiones individuales.
- **Puntuación:** sin cambios. La práctica y el archivo no dan puntos ni XP; el encargo mencionaba XP por práctica, pero las reglas actuales no la conceden.
- **Comprobaciones (Node 24):** ESLint, TypeScript, build, 8 Vitest, 72 Playwright e integración PostgreSQL local. La integración recorre dos cuentas nuevas: reto de hoy, puntos una sola vez, perfil, marcador de amistades, tercero bloqueado y cambio de día. Playwright repite el recorrido con dos contextos y Supabase simulado, a 320 px y escritorio. La imagen que falla se comprobó a mano en Chromium.
- **Bloqueo:** falta `MARVELLEAGUE_DB_URL` en `.env.supabase.local`. Las migraciones 023 a 033 siguen sin aplicar en remoto y falta la prueba con dos cuentas reales. Sin la 033, «Hoy» usa `ml_daily_available` (sin progreso parcial ni puntos) y no hay misiones nuevas ni portadas coleccionables.

## Migraciones aplicadas en Supabase de desarrollo · 17 de diciembre de 2026

- Proyecto `marvelleague-dev` (`csjbbcyxvixshzfssprl`), desde el editor SQL del panel. Antes había 006 a 022; se ensayó en una transacción revertida y después se aplicaron 023 a 033, sin borrar datos (no había jugadores).
- pgTAP: 32 de 33. Falla «the single administrator is configured» porque aún no hay administrador.
- Verificado: 15 diarios activos (Quiz, Guesser y 13 modos) preparados para ocho días, tres tareas `pg_cron` activas, `ml_today` denegada a invitados y 78 personajes.
- Se movió el comentario inicial de la migración 032 detrás de `begin;` para que `check-supabase` la acepte.
- Con autorización del propietario: la cuenta confirmada se dio de alta como jugador (`Nuno`, editable) y administrador; Site URL y una URL de redirección apuntan a `https://marvelleague-app.vercel.app`.
- Pendiente: activar MFA en esa cuenta (necesaria para emitir invitaciones), comprobar el correo de confirmación real y probar con dos cuentas. El sitio de Vercel sigue con el código anterior al rediseño.

## Alta sin código de invitación · 17 de diciembre de 2026

- A petición del propietario se quitó el código de invitación. `/#cuenta` pide correo, contraseña y usuario; hay que confirmar el correo. Cualquiera con el enlace puede entrar en la liga.
- `202612170034_open_registration.sql` añade `ml_join_open` (denegada a invitados), aplicada en `marvelleague-dev`. Las funciones y tablas de invitaciones se conservan sin uso.
- ESLint, TypeScript, build, 8 Vitest, integración PostgreSQL y 72 Playwright pasan. La web de Vercel aún pide código hasta que se publique.

## Fotos de personajes · 18 de diciembre de 2026

- `scripts/fetch-images.mjs` busca la foto principal de cada intérprete en Wikipedia y conserva solo las de Wikimedia Commons con licencia CC BY, CC BY-SA, CC0 o dominio público. Resultado: 80 de 81 personajes (falta Tony Leung). Las 80 direcciones respondieron como imagen.
- Universo muestra la foto con su autor y licencia en cada ficha, y la lista completa en «Créditos de las fotos». Si una foto no carga, queda el retrato original con iniciales.
- Películas y series siguen con carteles originales: no existen carteles oficiales con licencia libre. Origen y criterio en SOURCES.md.
- ESLint, build, 8 Vitest y 72 Playwright pasan. Publicado en `main` a petición del propietario.

## Alta sin correo e imágenes de personajes · 18 de diciembre de 2026

- A petición del propietario se desactivó «Confirm email» en `marvelleague-dev` (`mailer_autoconfirm: true`, verificado en la API pública). El alta deja la sesión iniciada y guardada en el navegador. No se ha creado ninguna cuenta de prueba. La recuperación de contraseña sigue dependiendo del correo.
- Las fotos de intérpretes se sustituyeron por 34 imágenes de los personajes (cosplay y figuras con licencia libre), revisadas una a una. Los 47 restantes usan iniciales; Commons respondió «demasiado ocupado» en parte de las búsquedas, así que no se agotaron todos.

## Universo por secciones · 18 de diciembre de 2026

- Universo tiene dos pestañas: Personajes (Vengadores, Guardianes, Villanos y secundarios) y Películas y series (Películas, Series de Marvel Studios, Series de Marvel Television), siguiendo las carpetas de los ZIP del propietario. Esos ZIP solo contenían carpetas vacías, así que no se importó ningún archivo.

## Mis películas, partida del día y rediseño · 18 de diciembre

- Los dos ZIP recibidos contienen solo carpetas vacías; se usa su estructura en Universo.
- Ilustraciones propias (SVG) para los personajes sin foto y para las portadas de películas y series.
- Nueva página «Mis películas»: la selección (guardada en el dispositivo) filtra los minijuegos de práctica; si no da para una partida se explica en pantalla. Sin marcar nada se usa todo.
- La práctica arranca con la partida del día (cambia a medianoche de Madrid); «Volver a jugar» genera una extra. El reto puntuado y las salas siguen en servidor y son iguales para todos.
- Comprobado en marvelleague-dev (solo lectura): 3 tareas pg_cron activas, 0 fallos, retos y Guesser preparados hasta el 25 de diciembre.
- Rediseño: capa `vivid.css`, inicio con acceso a Mis películas y carrusel de personajes, minijuegos agrupados por género.
- Verificado en local: ESLint y build correctos, 8/8 Vitest, integración PostgreSQL local 1/1, 74/74 Playwright.

## Preguntas, respuestas y aviso de resultado · 18 de diciembre

- Higher or Lower indica la película (título en español) y redacta la comparación; Timeline muestra el título en español.
- Corregido: la frase «inevitable» es de Endgame; en «¿quién falta?» de Wakanda ya no salen como opción falsa otros defensores; «¿en qué título salen ambos?» excluye películas donde también aparecen; sucesos con sujeto y «Orgocorp»; fichas de apariciones y equipo ampliadas; Grid no cuenta como «no humano» a quien no tiene especie registrada.
- Aviso de acierto o fallo grande, en verde o rojo, en todos los minijuegos.
- Revisión hecha a mano; no garantiza que no quede ningún error. El banco del reto diario en el servidor no se ha cambiado (requiere una migración nueva).
- Verificado en local: ESLint, build, 8/8 Vitest, integración PostgreSQL local 1/1, 74/74 Playwright.

## Fotos de personajes · 18 de diciembre

- 81 fotos aportadas por el usuario, recortadas a 400×400 en `public/personajes/`; se usan en retratos y portadas. Se retiran los créditos de Wikimedia de Universo.
- Verificado en local: ESLint, build, 8/8 Vitest y 74/74 Playwright.

## Carteles, logo, retos y perfil · 18 de diciembre
- 67 carteles de películas y series a 400×600 en `public/posters/`. Falta el de Guardians of the Galaxy Vol. 3.
- Logo y favicon nuevos (escudo con rayo); iconos PWA regenerados y caché del service worker en v2.
- Perfil: avatar desde los personajes, portada desde los carteles, botón «Sorpréndeme» y portada animada.
- Retos entre amigos: prueba de base de datos con un duelo completo (invitar, aceptar, 5 rondas, resultado y comparativa).
- Ejecutado: ESLint sin avisos, build, 8/8 Vitest, test:db 1/1 y 74/74 Playwright.
- Sin probar: un reto con dos cuentas reales en la web publicada.

## Inicio de sesión · 18 de diciembre
- Fallo revisado en los registros de Supabase: contraseña incorrecta en una cuenta ya existente.
- Casilla «Mostrar contraseña» y aviso en español cuando el correo ya tiene cuenta.
- Ejecutado: ESLint, build y 74/74 Playwright.

## Selector con fotos y preguntas difíciles · 18 de diciembre
- Grid, Draft y Guesser eligen personaje tocando su foto.
- 210 preguntas narrativas difíciles nuevas (333 en total), que salen antes que las fáciles; fuera las de fase.
- Nueva redacción de verdadero/falso, antes o después y reparto.
- Migración 202612180035 aplicada en marvelleague-dev (333 preguntas, 210 nuevas); web publicada (dc7cb1b).
- Ejecutado: ESLint, build, 8/8 Vitest, test:db 1/1. Playwright: 73/74 en la última pasada y las dos inestables, repetidas aparte.

## 156 personajes, fichas y perfil · 18 de diciembre
- 75 personajes nuevos con foto, intérprete, minibiografía y apariciones (Universo y favorito del perfil; los minijuegos siguen con 81).
- Universo: ficha propia por personaje y «quién sale en» cada película o serie.
- Logo y favicon nuevos, vista previa del favorito y cabecera con nombre y personaje.
- Migración 202612180036 aplicada en marvelleague-dev.
- Ejecutado: ESLint, build, Vitest, test:db 1/1 y Playwright 76/76.

## Personajes nuevos en juegos y preguntas · 18 de diciembre
- Los 75 personajes nuevos entran en las prácticas (`src/content/extra-characters.json`); los retos diarios Guesser y reparto siguen con la tabla anterior.
- 89 preguntas sobre ellos (422 en total): migración 202612180037 aplicada y web publicada (8c044e7).

## 18/12/2026 — Fases 4 a 6, opciones de la misma película y enlaces sin sesión de Vercel

- Universo y los juegos de práctica usan las seis fases.
- Las opciones falsas de reparto, citas y alineaciones salen de la película de la pregunta. Migración 038 (reparto diario) aplicada en remoto (268 filas, RLS activo, mode_pool actualizado) y código publicado; la web sirve el nuevo paquete.
- Ejecutado: ESLint, build, Vitest, test:db y Playwright 76/76.
- Vercel: protección de despliegues desactivada en marvelleague-app; las cuatro direcciones responden 200 sin sesión.
- Queda `scripts/_cov.mjs`, archivo temporal sin usar y fuera de Git, para borrar a mano.

## 18/12/2026 — Universo en el móvil

- En pantallas de hasta 640 px el menú inferior ocultaba Universo; ahora tiene un botón en la cabecera.
- Ejecutado: ESLint, build, Vitest y Playwright 76/76. Publicado.
