// Error de aplicación: el código es estable; el mensaje público nunca trae datos internos.
export class AppError extends Error {
  constructor(code, { status = 400, publicMessage } = {}) {
    super(code);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.publicMessage = publicMessage || 'No se pudo completar la operación.';
  }
}
export const badRequest = (code, msg) => new AppError(code, { status: 400, publicMessage: msg });
export const forbidden = (code = 'FORBIDDEN') => new AppError(code, { status: 403, publicMessage: 'No tienes permiso para esta acción.' });
export const notFound = (code = 'NOT_FOUND') => new AppError(code, { status: 404, publicMessage: 'No encontrado.' });
