// Configuración central. Los secretos llegan como secretos de la función Edge (Supabase → Edge Functions → Secrets). Nunca de archivos del repo.
const env = new Proxy({}, { get: (_t, k) => (typeof k === 'string' ? (globalThis.Deno?.env?.get(k) ?? globalThis.process?.env?.[k]) : undefined) });
const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

export const config = {
  version: env.APP_VERSION || '0.2.0',
  allowedDomain: env.ALLOWED_DOMAIN || 'connect.inc',
  allowedOrigins: (env.ALLOWED_ORIGINS || 'https://connect-assistance.github.io').split(',').map((s) => s.trim()).filter(Boolean),
  firebaseProjectId: env.FIREBASE_PROJECT_ID || 'kai-academy-connect',
  supabaseUrl: env.SUPABASE_URL,
  supabaseServiceKey: env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_KEY, // la inyecta Supabase en las Edge Functions
  schema: env.SUPABASE_SCHEMA || 'encuestas_calidad', // debe estar en "Exposed schemas" de Supabase
  rbacAppSlug: env.RBAC_APP_SLUG || 'encuestas-calidad',
  defaultRole: 'empleado', // cualquier @connect.inc autenticado sin fila de rol entra como empleado (igual que el sistema original)
  sessionMaxHours: num(env.SESSION_MAX_HOURS, 12), // para el cierre por vencimiento (próxima versión)
};

export function requireConfig(keys) {
  const missing = keys.filter((k) => !config[k]);
  if (missing.length) { const err = new Error(`Configuración faltante: ${missing.join(', ')}`); err.code = 'CONFIG_MISSING'; throw err; }
}
