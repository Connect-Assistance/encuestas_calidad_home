// Roles y permisos. Fuente de verdad: RBAC compartido de Connect (public.apps → roles → user_roles → role_permissions).
// Un permiso se escribe "pagina:funcion" (por ejemplo "worklist:work"). Un rol desconocido no tiene acceso (fail-closed).
const MAP = { admin: 'ADMIN', supervisor: 'SUPERVISION', empleado: 'EMPLEADO' };
export const toAppRole = (roleName) => MAP[String(roleName || '').toLowerCase()] ?? null;
export const can = (user, perm) => Array.isArray(user?.perms) && user.perms.includes(perm);
// Supervisión y Admin ven la hora exacta del trabajo de QA y la productividad del equipo.
export const isSupervision = (user) => can(user, 'supervision:view');
