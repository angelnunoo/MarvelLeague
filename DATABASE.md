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

El alta de MarvelLeague usa una invitación privada y espera que Supabase devuelva una sesión al registrar. En el proyecto de desarrollo, abre **Authentication → Sign In / Providers → Email**, desactiva **Confirm email** y guarda. La comprobación de invitación y el alta de jugador siguen siendo independientes. [Configuración de Auth](https://supabase.com/docs/guides/auth/general-configuration).

La confirmación automática se aplica al alta. Auth comprueba el estado de confirmación de las cuentas existentes cuando acceden con contraseña. Para una cuenta de prueba pendiente y expresamente autorizada, identifica su UUID en **Authentication → Users** y usa la administración de Auth con `updateUserById(id, { email_confirm: true })` desde un entorno de confianza. Esto conserva el UUID y sus relaciones de liga. [Implementación de acceso por contraseña](https://github.com/supabase/auth/blob/master/internal/api/token.go), [API administrativa de usuarios](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid).

La recuperación de contraseña sigue siendo un envío por correo. Con el SMTP predeterminado de Supabase, el envío está limitado a las direcciones del equipo del proyecto. Para recuperar cuentas de jugadores externos, configura SMTP personalizado y comprueba la entrega en los registros de Auth y del proveedor. [Configuración de SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp).

En Auth → SMTP Settings, activa Custom SMTP y guarda la dirección y el nombre del remitente, el host y puerto SMTP, y el usuario y la contraseña SMTP del proveedor. Verifica el remitente y, si el proveedor lo exige, el dominio y sus registros DNS en el panel del proveedor. Mantén activada la confirmación de correo. [SMTP del proyecto de desarrollo](https://supabase.com/dashboard/project/csjbbcyxvixshzfssprl/auth/smtp).

En Auth → URL Configuration, usa `http://localhost:4174/` como Site URL si esa es la entrada principal de este entorno de desarrollo y añade `http://localhost:4174/` y `http://localhost:5173/` a Redirect URLs si se usan ambas. La recuperación solicita el origen local con una barra final. La aplicación procesa la devolución de Auth y luego abre `/#cuenta`. [Redirecciones de Supabase Auth](https://supabase.com/docs/guides/auth/redirect-urls).

Para comprobar la recuperación, usa un buzón de prueba externo al equipo. Solicita «He olvidado mi contraseña», correlaciona el intento en los registros de Auth y del proveedor y abre el enlace recibido en la ventana de prueba. Guarda una contraseña nueva, cierra sesión y verifica el acceso con ella. [Registros de Auth del proyecto](https://supabase.com/dashboard/project/csjbbcyxvixshzfssprl/logs/auth-logs).

El proveedor Google figura desactivado. Su habilitación requiere las credenciales OAuth de Google en el panel de Supabase y registrar la URL de callback que muestra ese panel. Configura las credenciales en el panel, fuera de las variables públicas de Vite.

La prueba de tres sesiones usa una clave de servicio privada exclusivamente durante el ensayo. La prueba sale antes de crear usuarios si falta esa clave.
