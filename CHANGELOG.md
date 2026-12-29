# Changelog

## v0.3.0 — 2026-12-29

El login y la pantalla principal ahora usan la API del servidor (`encuestas-api`).

- Al iniciar sesión, el servidor valida el token y registra el ingreso en la bitácora. Si no lo confirma, no se entra (fail-closed).
- Un intento con cuenta fuera de `@connect.inc` o sin correo verificado queda registrado como rechazado.
- La pantalla principal consulta `/me` y muestra correo y rol (empleado, supervisor o admin).
- Salir registra el cierre de sesión; si la sesión supera 12 horas se registra el vencimiento y se pide volver a entrar.
- Nuevo cliente `web/api.js` con pruebas (23 pruebas en total).
- Requisito: el dominio donde se publica la página debe estar permitido en CORS de la función (por defecto `https://connect-assistance.github.io`; otro dominio se agrega con el secreto `ALLOWED_ORIGINS`).

## v0.2.1 — 2026-12-28

Corrección de CI: el workflow `CI` ahora ejecuta `npm ci` antes de `npm test` (la API usa `zod` y `jose`). Sin cambios funcionales.

Despliegue: la versión del CLI de Supabase queda fijada en 3.8.0. Con `latest`, el paso de instalación falló por límite de uso de la API de GitHub.

## v0.2.0 — 2026-12-28

API del servidor (función Edge `encuestas-api`, independiente de la `api` del panel de auditoría).

- Verificación real del token de Firebase en el servidor: firma, emisor, audiencia, vencimiento, correo verificado, dominio `@connect.inc` y proveedor google.com.
- Roles desde el RBAC compartido (app `encuestas-calidad`). Quien no tiene fila de rol entra como `empleado`; un rol desconocido se rechaza (fail-closed).
- Bitácora de sesiones (requisito B): `/session/login`, `/session/logout`, `/session/expired`, `/session/rejected`, con hora del servidor y solo adición. `/audit-log` (solo Supervisión) con filtros y duración de sesión; zona horaria America/Puerto_Rico.
- Catálogos `/catalog/motivos` y `/catalog/analistas`.
- `POST /investigaciones`: guarda la investigación de QA con las validaciones del expediente (analista autorizado, motivo en catálogo, comentario de 10 o más caracteres, estrellas enteras entre 1 y la escala). El correo del analista sale del token, no del cuerpo.
- Pendiente (necesita BigQuery y `Código.gs`): comprobar que el PO existe en la vista del país, lista de trabajo, dashboard y los 18 motivos iniciales.
- Flujo de despliegue `deploy-api.yml` (requiere el secreto `SUPABASE_ACCESS_TOKEN` en el repo).
- 18 pruebas automáticas.

## v0.1.0 — 2026-12-28

Pantalla de inicio de sesión de Encuestas de Calidad.

- Login con Google (Firebase Auth), restringido a cuentas `@connect.inc` con correo verificado.
- Cualquier empleado `@connect.inc` puede entrar; el rol (empleado o Supervisión) lo resolverá el servidor, como en el sistema original.
- Pantalla posterior al login (`app.html`) con el correo del usuario y botón Salir. Sin sesión válida vuelve al login.
- Reglas de acceso del navegador en `web/acceso.js`, con pruebas. La validación real del token es del servidor (próxima versión).
- Base de datos y roles: ver migración `v2_0_0_encuestas_calidad_esquema_y_roles` en Supabase (esquema `encuestas_calidad`).
