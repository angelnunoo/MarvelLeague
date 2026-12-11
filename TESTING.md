# Pruebas

- `npm test` comprueba generadores, Wordle, Guesser, comparaciones, cambios horarios y el filtro de Emoji.
- `npm run test:db` utiliza PostgreSQL embebido PGlite. Prueba los generadores, permisos, reenvíos, puntuaciones y flujos completos de las RPC. Esta prueba usa identidades de prueba de PostgreSQL.
- `npm run check:supabase -- --test` ejecuta pgTAP en Supabase real. La transacción de prueba se revierte. `--upgrade` confirma migraciones únicamente después de sus comprobaciones.
- `npm run test:auth` requiere `MARVELLEAGUE_SUPABASE_SERVICE_ROLE_KEY` en la configuración privada de desarrollo. Crea y retira tres cuentas temporales mediante el API de administración, confirma las cuentas sin enviarles correos y prueba concurrencia, aislamiento, chat y reconexión. La ejecución sigue pendiente de la clave.
- `npm run build` y `npm run test:e2e` verifican el build y los flujos públicos en Playwright para escritorio y móvil. Instala Chromium con `npx playwright install chromium`.

El resultado de las ejecuciones y los límites de cobertura figuran en PROGRESS.md.

