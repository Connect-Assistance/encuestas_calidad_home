# Changelog

## v0.1.0 — 2026-12-28

Pantalla de inicio de sesión de Encuestas de Calidad.

- Login con Google (Firebase Auth), restringido a cuentas `@connect.inc` con correo verificado.
- Cualquier empleado `@connect.inc` puede entrar; el rol (empleado o Supervisión) lo resolverá el servidor, como en el sistema original.
- Pantalla posterior al login (`app.html`) con el correo del usuario y botón Salir. Sin sesión válida vuelve al login.
- Reglas de acceso del navegador en `web/acceso.js`, con pruebas. La validación real del token es del servidor (próxima versión).
- Base de datos y roles: ver migración `v2_0_0_encuestas_calidad_esquema_y_roles` en Supabase (esquema `encuestas_calidad`).
