import { test } from 'node:test';
import assert from 'node:assert/strict';
import { llamar, ApiError, sesionVencida, guardarSesion, leerSesion, borrarSesion } from '../web/api.js';

const resp = (status, data) => ({ ok: status < 400, status, json: async () => data });

test('llamar envía el token y devuelve el JSON', async () => {
  let visto;
  const f = async (url, o) => { visto = { url, o }; return resp(200, { ok: true }); };
  const r = await llamar('https://x/api', 'TOK', 'POST', '/session/login', { sesion_id: 'a' }, f);
  assert.equal(r.ok, true);
  assert.equal(visto.url, 'https://x/api/session/login');
  assert.equal(visto.o.headers.authorization, 'Bearer TOK');
  assert.equal(visto.o.body, '{"sesion_id":"a"}');
});
test('llamar lanza ApiError con el código del servidor', async () => {
  await assert.rejects(llamar('https://x', 't', 'GET', '/me', null, async () => resp(403, { error: 'DOMAIN_NOT_ALLOWED' })), (e) => e instanceof ApiError && e.status === 403 && e.code === 'DOMAIN_NOT_ALLOWED');
});
test('llamar: sin red → RED', async () => {
  await assert.rejects(llamar('https://x', 't', 'GET', '/me', null, async () => { throw new Error('x'); }), (e) => e.code === 'RED');
});
test('sesionVencida', () => {
  assert.equal(sesionVencida(0, 11 * 3600e3, 12), false);
  assert.equal(sesionVencida(0, 13 * 3600e3, 12), true);
});
test('guardar, leer y borrar sesión', () => {
  const m = new Map(); const st = { setItem: (k, v) => m.set(k, v), getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k) };
  assert.equal(leerSesion(st), null);
  guardarSesion(st, 'abc', 5);
  assert.deepEqual(leerSesion(st), { id: 'abc', inicio: 5 });
  m.set('encuestas.sesion', '{basura');
  assert.equal(leerSesion(st), null);
  guardarSesion(st, 'abc', 5); borrarSesion(st);
  assert.equal(leerSesion(st), null);
});
