# Base de datos

El esquema privado `marvelleague` guarda catálogo, desafíos, intentos, puntuaciones, perfiles, salas, alianzas y torneos. Las tres publicaciones Realtime exponen cambios de sala y mensajes mediante tablas protegidas por RLS. El cliente no recibe soluciones de desafíos activos en las RPC.

Las migraciones 001 a 005 se aplicaron juntas en Supabase de desarrollo. Las posteriores se registran en `marvelleague.migrations` y se aplican de forma incremental, con comprobación pgTAP antes de confirmar. El diagnóstico comprueba que la URI pertenece al proyecto previsto y valida el certificado y el hostname.

```powershell
npm run check:supabase
npm run check:supabase -- --test
npm run check:supabase -- --upgrade
```

El diagnóstico lee `MARVELLEAGUE_DB_URL` del archivo local `.env.supabase.local`. Si viene dentro de una carpeta homónima, acepta también `.env.supabase.local/.env.supabase.local`. Lee el certificado raíz local de `.env.supabase-ca.crt`. Los datos de conexión permanecen en el servidor y fuera del repositorio.

`--bind-admin` vincula la cuenta confirmada prevista sin sustituir una vinculación existente. La cuenta ya está vinculada. El autenticador TOTP se configura y verifica desde Mi cuenta. Las funciones administrativas exigen la cuenta vinculada y una sesión AAL2.

Los trabajos de Cron preparan siete días por adelantado. Cada inicio competitivo usa la fecha de Europe/Madrid y una clave única por jugador, fecha y modalidad. Las instantáneas publicadas conservan su contenido. Los torneos mantienen la lógica del cuadro y de sus duelos en PostgreSQL.


## Configuración externa

Auth acepta registro por correo y requiere confirmación. Verifica los remitentes y la entrega del proveedor SMTP de desarrollo. Configura la URL de sitio y permite las URL de retorno de los orígenes que se usan para desarrollo, normalmente `http://localhost:5173/`. La confirmación por correo y los enlaces de recuperación vuelven a ese origen.

El proveedor Google figura desactivado. Su habilitación requiere las credenciales OAuth de Google en el panel de Supabase y registrar la URL de callback que muestra ese panel. Configura las credenciales en el panel, fuera de las variables públicas de Vite.

La prueba de tres sesiones usa una clave de servicio privada exclusivamente durante el ensayo. La prueba sale antes de crear usuarios si falta esa clave.