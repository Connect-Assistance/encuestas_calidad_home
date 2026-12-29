// Reglas de acceso del lado del navegador (solo experiencia de usuario).
// La validación REAL (firma del token, emisor, destinatario, vencimiento, correo verificado y claim hd)
// la hace el servidor en cada llamada. Aquí solo se evita mostrar pantallas a quien no corresponde.
export const MENSAJES = {
  DOMINIO: (d) => `Usa tu cuenta corporativa @${d}.`,
  CORREO: 'Tu correo no está verificado en Google. Verifícalo e inténtalo de nuevo.',
  CANCELADO: 'Se cerró la ventana de Google antes de terminar. Inténtalo de nuevo.',
  DOMINIO_NO_AUTORIZADO: 'Este sitio todavía no está autorizado para iniciar sesión. Avisa a TI.',
  SERVIDOR: 'No se pudo confirmar tu ingreso con el servidor. Inténtalo de nuevo; si sigue, avisa a TI.',
  OTRO: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
};

/** Devuelve null si el usuario puede continuar, o la clave del mensaje de rechazo. */
export function motivoRechazo(user, dominioPermitido) {
  const email = String((user && user.email) || '').trim().toLowerCase();
  if (!email || !email.endsWith('@' + String(dominioPermitido).toLowerCase())) return 'DOMINIO';
  if (!user.emailVerified) return 'CORREO';
  return null;
}

/** Traduce el error de Firebase a la clave del mensaje que se muestra. */
export function claveDeError(e) {
  const c = e && e.code;
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return 'CANCELADO';
  if (c === 'auth/unauthorized-domain') return 'DOMINIO_NO_AUTORIZADO';
  return 'OTRO';
}

export function textoMensaje(clave, dominio) {
  const m = MENSAJES[clave] || MENSAJES.OTRO;
  return typeof m === 'function' ? m(dominio) : m;
}
