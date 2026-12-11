# MarvelLeague

Liga privada de minijuegos del UCM. La práctica funciona como invitado. El diario, las salas, el chat, las alianzas y los torneos necesitan Supabase y una cuenta invitada.

```powershell
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
npm run test:e2e
```

Para conectar Auth, copia `.env.example` a `.env.local`. Para PostgreSQL remoto, guarda `MARVELLEAGUE_DB_URL` con una contraseña válida en `.env.supabase.local`. Mantén ese archivo fuera de Git. La aplicación solo consume las dos variables públicas con prefijo `VITE_`.

Consulta [DATABASE.md](DATABASE.md) para el orden de las migraciones y la cuenta administradora. [PROGRESS.md](PROGRESS.md) recoge las funciones verificadas y el trabajo pendiente. `netlify.toml` prepara el build para un futuro despliegue.

Para preparar Chromium para Playwright, ejecuta npx playwright install chromium. El ensayo PostgreSQL remoto se documenta en DATABASE.md.
