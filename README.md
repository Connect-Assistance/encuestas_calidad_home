# Encuestas de Calidad · Hogar Puerto Rico y Colombia

Reemplazo seguro del Apps Script "Gestión de Encuestas de Calidad" (v0.8.3 del expediente técnico v1.2).
Mismo comportamiento funcional; cambia lo necesario por seguridad.

## Estado
- **v0.1.0**: inicio de sesión con Google (`@connect.inc`).
- Próximo: API (Supabase Edge Function), lectura de BigQuery con cuenta de servicio de solo lectura, Gestión de Encuestas, Dashboard General, Tendencias, Supervisión y bitácora de sesiones.

## Arquitectura
- **Front:** páginas estáticas (`web/`), sin dependencias que instalar.
- **Autenticación:** Firebase Auth con Google (proyecto `kai-academy-connect`), solo `@connect.inc`.
- **Datos de la aplicación:** Supabase, esquema `encuestas_calidad` (acceso solo desde la Edge Function).
- **Roles:** RBAC compartido de Connect, app `encuestas-calidad` (empleado, supervisor, admin).

## Seguridad
- Ningún secreto vive en este repositorio. La configuración de Firebase es pública por diseño.
- La validación del navegador es solo de experiencia de usuario; el servidor valida cada llamada.

## Pruebas
```bash
npm test
```

## Requisito para publicar
Agregar el dominio donde se publique (por ejemplo `connect-assistance.github.io`) en Firebase Console → Authentication → Settings → **Authorized domains**. Sin eso, Google rechaza el inicio de sesión (`auth/unauthorized-domain`).
