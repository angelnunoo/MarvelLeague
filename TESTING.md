# Pruebas

- `npm test` comprueba generadores, Wordle, Guesser, comparaciones, cambios horarios y el filtro de Emoji.
- `npm run test:db` utiliza PostgreSQL embebido PGlite. Prueba los generadores, permisos, reenvíos, puntuaciones y flujos completos de las RPC. Esta prueba usa identidades de prueba de PostgreSQL.
- `npm run check:supabase -- --test` ejecuta pgTAP en Supabase real. La transacción de prueba se revierte. `--upgrade` confirma migraciones únicamente después de sus comprobaciones.
- `npm run test:auth` requiere `MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY` en la configuración privada de desarrollo. Crea y retira tres cuentas temporales mediante el API de administración, confirma las cuentas sin enviarles correos y prueba concurrencia, aislamiento, chat y reconexión. La ejecución sigue pendiente de la clave.
- `npm run build` y `npm run test:e2e` verifican el build y los flujos públicos en Playwright para escritorio y móvil. Instala Chromium con `npx playwright install chromium`.

El resultado de las ejecuciones y los límites de cobertura figuran en PROGRESS.md.


## Revisión local de diciembre

- `npm run test:variety` regenera VARIETY.md para 365 días, cuatro dificultades y cuatro juegos.
- `npm run test:db` instala las migraciones locales en memoria, ejecuta pgTAP sin los dos controles de Cron y recorre el flujo de tres perfiles. También importa el banco dos veces y valida el archivo.
- `npm run check:supabase -- --rehearse-upgrade` ensaya la actualización en una transacción que revierte. Exige la conexión PostgreSQL privada y la comprobación del destino. La operación test:auth requiere además la clave de servidor para las cuentas efímeras.
- El archivo se abre en #diario, botón Archivo. Los días anteriores se calculan en Europe/Madrid. El historial de Guesser del archivo se corrige sin insertar intentos.

La prueba e2e/connected.spec.ts se ejecuta con el frontend de desarrollo configurado. No usa cuentas reales ni llama al Supabase remoto. Las solicitudes REST se interceptan y se envían a una base PostgreSQL local creada por tests/local-schema.mjs. El transporte y la identidad simulada no acreditan el proveedor Auth ni la entrega de Realtime. Para estas pruebas se usan tres identidades aisladas, altas con código de invitación, solicitud y aceptación de amistad, dos desafíos de cinco rondas, Last Standing y Boss Battle, los 15 diarios, archivo de Guesser y bloqueo.

Para usar la vista previa que ya se encuentra en ejecución, establece MARVELLEAGUE_E2E_URL en http://localhost:4174 al ejecutar Playwright. Si no está en marcha, ejecuta primero npm run build y después npm run test:e2e.
