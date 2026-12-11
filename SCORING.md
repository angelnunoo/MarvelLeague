# Puntuación

- Quiz diario concede 100 puntos por acierto hasta 1000.
- Los otros diarios de respuesta conceden `floor(1000 × aciertos / rondas programadas)`. Survival cierra al primer fallo y Speedrun usa el tiempo de apertura guardado en servidor.
- Guesser diario concede `max(0, 1000 - 70 × fallos - 120 × pistas)`. Se concede al acertar, una sola vez por día.
- Una partida diaria finalizada concede `50 + 10 × aciertos` XP. Cada completado competitivo existe una sola vez. El nivel es `1 + floor(sqrt(XP / 150))`. Los puntos mensuales y el rango se calculan aparte.
- Guerras de alianzas comparan el promedio de puntos diarios de los integrantes fijados en la aceptación, durante el intervalo pactado.
- Los duelos de torneo ordenan por aciertos, intentos y el tiempo registrado en servidor. Si las métricas coinciden, se abre otro duelo. Las victorias avanzan el cuadro. Las salas amistosas y prácticas no modifican puntos de temporada ni ELO.

