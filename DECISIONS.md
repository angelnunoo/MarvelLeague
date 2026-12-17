# Decisiones

- Se conservan los diez minijuegos iniciales, la arquitectura React y Supabase y los títulos originales del catálogo. Para preguntas por fecha se usan estrenos comerciales en EE. UU.
- Las prácticas son locales y carecen de efectos en la clasificación. El diario fija el mismo contenido por día y juego para todos los participantes. Las opciones de dificultad nuevas se aplican a las prácticas con contenido suficiente.
- El catálogo de series registra fecha de debut y primera fase cuando procede. Las habilidades y etiquetas narrativas reflejan las fichas editoriales registradas.
- La vista de spoilers de práctica usa las obras seleccionadas en este navegador. Las partidas puntuables conservan contenido común.
- La clasificación mensual suma puntos diarios. Los torneos privados y las salas amistosas no modifican puntos de temporada ni ELO.
- Las guerras programadas comienzan al día siguiente de su aceptación y usan el promedio de puntos de la plantilla congelada. El código de guerra es independiente del código de invitación.


## 13 de diciembre de 2026
- Una invitación dirigida caduca en 24 horas. La aceptación crea la sala en una transacción con bloqueo de fila. La persona que acepta es anfitriona. Las revanchas conservan los dos jugadores autorizados.
- Los duelos usan el generador de cinco preguntas existente y el reloj PostgreSQL. El plazo por ronda es de 90 segundos en directo y 24 horas en asíncrono. El desempate sigue aciertos descendentes, intentos ascendentes y milisegundos ascendentes.
- Se guarda el identificador de la última práctica en localStorage para el acceso rápido. No se han incorporado obras ni datos externos.

## Recuperación de práctica y variedad

- Guesser y Emoji guardan en la pestaña la semilla, los identificadores de intentos o puntuaciones locales y el uso de pistas. Los récords por dificultad son exclusivamente locales. Las partidas puntuables se recuperan por RPC.
- La rotación de práctica conserva hasta 46 identificadores recientes y los del último recorrido de cada modo. Las preguntas con dos películas exigen ambas en el filtro. Los datos narrativos privados se proyectan al banco de juego sin explicaciones ni variantes en las instantáneas.
