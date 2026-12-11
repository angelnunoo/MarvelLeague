# Seguridad

RLS protege las tablas. Las RPC comprueban identidad, membresía, bloqueos y, para administración, la cuenta vinculada y AAL2. Las invitaciones aleatorias se guardan como hashes SHA-256. Las salas no exponen soluciones activas ni permiten al cliente escribir resultados. Las respuestas competitivas se procesan con bloqueo transaccional y claves únicas. Los canales Realtime publican exclusivamente información filtrada por membresía. El chat aplica un límite de envíos por jugador.

Los archivos de conexión y las claves de servicio se mantienen en configuración privada. El certificado de Supabase y el hostname se verifican. El service worker almacena recursos públicos concretos.

Pendientes de auditoría integral: autenticación y Realtime con cuentas de desarrollo reales, separación de producción, backup restaurable, límites adicionales, privacidad avanzada y revisión de despliegue.

