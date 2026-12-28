// Verifica el token de Firebase (ID token de Google) sin SDK de administrador: firma, emisor, audiencia y vencimiento.
// Nota: los ID tokens de Firebase no traen el claim "hd" de Google; el control equivalente es correo verificado +
// dominio del correo + proveedor google.com, que se comprueban aquí en el servidor (nunca en el navegador).
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AppError } from '../_shared/errors.js';

const GOOGLE_JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

export function createVerifier({ projectId, allowedDomain, jwks }) {
  const keys = jwks || createRemoteJWKSet(new URL(GOOGLE_JWKS));
  return async function verify(token) {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, keys, { issuer: `https://securetoken.google.com/${projectId}`, audience: projectId, clockTolerance: 5 }));
    } catch {
      throw new AppError('BAD_TOKEN', { status: 401, publicMessage: 'Sesión inválida o vencida.' });
    }
    const email = String(payload.email || '').toLowerCase();
    return {
      email, name: typeof payload.name === 'string' ? payload.name.slice(0, 120) : null,
      sub: String(payload.sub || ''), authTime: payload.auth_time ?? 0,
      emailVerified: payload.email_verified === true,
      domainOk: email.endsWith(`@${allowedDomain}`),
      providerOk: payload.firebase?.sign_in_provider === 'google.com',
    };
  };
}
