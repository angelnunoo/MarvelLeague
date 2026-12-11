# Arquitectura

Vite sirve la SPA React con navegación por fragmento. Los generadores de práctica comparten catálogo editorial y semillas reproducibles. El servicio de Supabase conserva la autoridad sobre autenticación, permisos, desafíos, temporizadores y resultados.

El servidor mantiene dos clases de instantáneas de desafío, las de preguntas de opción múltiple y las de Guesser. Los trabajos de Supabase Cron preparan siete días de contenido. Las claves primarias y los bloqueos impiden duplicación de intentos y puntuaciones durante los reenvíos.

Las tablas protegidas por RLS publican cambios de salas y mensajes con Realtime. Las salas y los torneos verifican la membresía en cada operación. Los perfiles consultan resultados finalizados y las recompensas guardan una entrada única por hito.

Las migraciones aditivas conservan las tablas y su historial. El service worker ofrece una página sin conexión y limita su caché a recursos públicos del mismo origen.

