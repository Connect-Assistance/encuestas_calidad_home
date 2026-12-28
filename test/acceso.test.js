import test from 'node:test';
import assert from 'node:assert/strict';
import { motivoRechazo, claveDeError, textoMensaje } from '../web/acceso.js';

const D = 'connect.inc';

test('acepta una cuenta @connect.inc con correo verificado', () => {
  assert.equal(motivoRechazo({ email: 'ana@connect.inc', emailVerified: true }, D), null);
});
test('ignora mayúsculas y espacios en el correo', () => {
  assert.equal(motivoRechazo({ email: '  Ana@Connect.INC ', emailVerified: true }, D), null);
});
test('rechaza cuentas personales y de otros dominios', () => {
  assert.equal(motivoRechazo({ email: 'ana@gmail.com', emailVerified: true }, D), 'DOMINIO');
  assert.equal(motivoRechazo({ email: 'ana@otra-empresa.com', emailVerified: true }, D), 'DOMINIO');
});
test('rechaza dominios que solo contienen o imitan connect.inc', () => {
  assert.equal(motivoRechazo({ email: 'ana@connect.inc.evil.com', emailVerified: true }, D), 'DOMINIO');
  assert.equal(motivoRechazo({ email: 'ana@evilconnect.inc', emailVerified: true }, D), 'DOMINIO');
});
test('rechaza correo sin verificar o usuario sin correo', () => {
  assert.equal(motivoRechazo({ email: 'ana@connect.inc', emailVerified: false }, D), 'CORREO');
  assert.equal(motivoRechazo({ emailVerified: true }, D), 'DOMINIO');
  assert.equal(motivoRechazo(null, D), 'DOMINIO');
});
test('traduce los errores de Firebase a mensajes claros', () => {
  assert.equal(claveDeError({ code: 'auth/popup-closed-by-user' }), 'CANCELADO');
  assert.equal(claveDeError({ code: 'auth/unauthorized-domain' }), 'DOMINIO_NO_AUTORIZADO');
  assert.equal(claveDeError(new Error('x')), 'OTRO');
});
test('el mensaje de dominio menciona el dominio permitido', () => {
  assert.match(textoMensaje('DOMINIO', D), /@connect\.inc/);
});
