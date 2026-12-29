// Cliente del API de Encuestas. El navegador solo envía el token de Firebase; el servidor decide todo.
export const nuevaSesionId = () => crypto.randomUUID();

export class ApiError extends Error {
  constructor(status, code) { super(code || `HTTP_${status}`); this.status = status; this.code = code || `HTTP_${status}`; }
}

/** Llama al API con el token de Firebase. Lanza ApiError con el código estable del servidor. */
export async function llamar(base, token, metodo, ruta, cuerpo, fetchFn = fetch) {
  let res;
  try {
    res = await fetchFn(`${base}${ruta}`, {
      method: metodo,
      headers: { authorization: `Bearer ${token}`, ...(cuerpo ? { 'content-type': 'application/json' } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch { throw new ApiError(0, 'RED'); }
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  if (!res.ok) throw new ApiError(res.status, data?.error);
  return data;
}

/** ¿La sesión superó el máximo? (el servidor registra el vencimiento; esto solo fuerza volver a entrar). */
export const sesionVencida = (inicioMs, ahoraMs, maxHoras) => ahoraMs - inicioMs > maxHoras * 3600 * 1000;

const CLAVE = 'encuestas.sesion';
export const guardarSesion = (storage, id, inicioMs) => storage.setItem(CLAVE, JSON.stringify({ id, inicio: inicioMs }));
export function leerSesion(storage) {
  try { const s = JSON.parse(storage.getItem(CLAVE)); return s && s.id && Number.isFinite(s.inicio) ? s : null; } catch { return null; }
}
export const borrarSesion = (storage) => storage.removeItem(CLAVE);
