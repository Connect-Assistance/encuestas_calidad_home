// Reglas de la investigación de QA, tomadas del expediente técnico v1.2 (sección 2.4). Funciones puras, sin red.
export const PAISES = ['Puerto Rico', 'Colombia', 'México', 'Costa Rica'];
export const MIN_COMENTARIO = 10;
export const MAX_COMENTARIO = 4000;

/** Compara nombres sin tildes ni mayúsculas ni espacios extra (para la lista de analistas autorizados). */
export const normaliza = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export function comentarioValido(texto) {
  const t = String(texto ?? '').trim();
  return t.length >= MIN_COMENTARIO && String(texto).length <= MAX_COMENTARIO;
}

/** Estrellas modificadas: opcionales; si vienen, enteros entre 1 y la escala de la encuesta (5 o 10). */
export function estrellasValidas(valor, escala) {
  if (valor === undefined || valor === null) return true;
  return Number.isInteger(valor) && valor >= 1 && valor <= escala;
}

/** Día (zona America/Puerto_Rico) en que se trabajó la encuesta: los empleados reciben solo el día, no la hora (expediente 4.3). */
export const soloFecha = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Puerto_Rico' });
