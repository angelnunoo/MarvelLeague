# Progreso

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

