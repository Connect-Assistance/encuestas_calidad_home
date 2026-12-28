// Logs estructurados. REGLA: nunca PII ni contenido de las encuestas (comentarios de clientes, nombres): solo IDs, códigos y duraciones.
const FORBIDDEN = new Set(['comentarios', 'comentario', 'cliente', 'conductor', 'agente', 'body', 'message', 'stack', 'email']);
export function log(severity, event, fields = {}) {
  const entry = { severity, event, time: new Date().toISOString() };
  for (const [k, v] of Object.entries(fields)) if (!FORBIDDEN.has(k)) entry[k] = v;
  console.log(JSON.stringify(entry));
}
export const info = (event, f) => log('INFO', event, f);
export const warn = (event, f) => log('WARNING', event, f);
export const error = (event, f) => log('ERROR', event, f);
export const safeError = (err) => ({ errName: err?.name, errCode: err?.code || err?.status || err?.statusCode });
