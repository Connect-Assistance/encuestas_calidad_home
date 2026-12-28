// Pruebas del API con dependencias falsas (sin red ni Supabase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../supabase/functions/encuestas-api/app.js';
import { AppError } from '../supabase/functions/_shared/errors.js';

const EMP = ['worklist:view', 'worklist:work', 'dashboard:view'];
const SUP = [...EMP, 'trends:view', 'supervision:view', 'auditlog:view'];
const USERS = { 'sup@connect.inc': { roleName: 'supervisor', perms: SUP }, 'raro@connect.inc': { roleName: 'inventado', perms: ['worklist:view'] } };
const SID = '11111111-1111-4111-8111-111111111111';

function fakeStore() {
  const sesiones = []; const inv = [];
  return {
    sesiones, inv,
    getUserAccess: async (e) => USERS[e] ?? null,
    getRolePerms: async () => EMP,
    getMotivos: async () => [{ id: 1, nombre: 'Error de calificación', orden: 1 }],
    getAnalistas: async () => [{ id: 1, nombre: 'Nicole Velez' }],
    insertInvestigacion: async (r) => { inv.push(r); return { id: 'x1', fecha_registro: '2026-12-28T10:00:00Z' }; },
    recordSession: async (r) => { sesiones.push({ ...r, ts: new Date().toISOString() }); return true; },
    listBitacora: async () => sesiones.map((s, i) => ({ id: i, ...s })),
    loginTimes: async () => ({ [SID]: '2026-12-28T09:00:00Z' }),
  };
}
const verify = async (t) => {
  if (t === 'bad') throw new AppError('BAD_TOKEN', { status: 401 });
  const [email, flag] = t.split('|');
  return { email, name: 'N', sub: 's', authTime: 1, emailVerified: flag !== 'unverified', domainOk: email.endsWith('@connect.inc'), providerOk: true };
};
const setup = () => { const store = fakeStore(); return { store, h: createHandler({ store, verify }) }; };
const call = (h, method, path, token, body) => h(new Request(`https://x.test/functions/v1/encuestas-api${path}`, {
  method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }));
const INV = { po_number: 'PO1', pais: 'Puerto Rico', escala: 5, analista_qa: 'nicole velez', motivo_principal: 'Error de calificación', comentarios: 'Cliente confundió la escala.' };

test('health sin token', async () => { const { h } = setup(); assert.equal((await call(h, 'GET', '/health')).status, 200); });
test('sin token → 401, token malo → 401', async () => {
  const { h } = setup();
  assert.equal((await call(h, 'GET', '/me')).status, 401);
  assert.equal((await call(h, 'GET', '/me', 'bad')).status, 401);
});
test('correo fuera de @connect.inc o sin verificar → 403', async () => {
  const { h } = setup();
  assert.equal((await call(h, 'GET', '/me', 'x@gmail.com')).status, 403);
  assert.equal((await call(h, 'GET', '/me', 'sup@connect.inc|unverified')).status, 403);
});
test('empleado sin fila de rol entra como empleado', async () => {
  const { h } = setup();
  const r = await (await call(h, 'GET', '/me', 'nuevo@connect.inc')).json();
  assert.equal(r.user.role, 'empleado');
  assert.ok(!r.user.perms.includes('auditlog:view'));
});
test('rol desconocido → 403 (fail-closed)', async () => {
  const { h } = setup(); assert.equal((await call(h, 'GET', '/me', 'raro@connect.inc')).status, 403);
});
test('login y logout se registran en la bitácora con la sesión', async () => {
  const { h, store } = setup();
  assert.equal((await call(h, 'POST', '/session/login', 'nuevo@connect.inc', { sesion_id: SID })).status, 200);
  assert.equal((await call(h, 'POST', '/session/logout', 'nuevo@connect.inc', { sesion_id: SID })).status, 200);
  assert.deepEqual(store.sesiones.map((s) => s.evento), ['login', 'logout_voluntario']);
  assert.equal((await call(h, 'POST', '/session/login', 'nuevo@connect.inc', { sesion_id: 'no-uuid' })).status, 400);
});
test('intento rechazado queda registrado', async () => {
  const { h, store } = setup();
  assert.equal((await call(h, 'POST', '/session/rejected', 'x@gmail.com', { motivo: 'DOMINIO' })).status, 200);
  assert.equal(store.sesiones[0].evento, 'rechazado');
  assert.equal((await call(h, 'POST', '/session/rejected', 'bad', { motivo: 'DOMINIO' })).status, 401);
});
test('bitácora: solo supervisión, con duración de sesión', async () => {
  const { h } = setup();
  assert.equal((await call(h, 'GET', '/audit-log', 'nuevo@connect.inc')).status, 403);
  await call(h, 'POST', '/session/logout', 'sup@connect.inc', { sesion_id: SID });
  const r = await (await call(h, 'GET', '/audit-log', 'sup@connect.inc')).json();
  assert.equal(r.timezone, 'America/Puerto_Rico');
  assert.ok(r.events.some((e) => e.evento === 'logout_voluntario' && e.duracion_seg > 0));
});
test('investigación válida se guarda con el nombre canónico del analista y el correo del token', async () => {
  const { h, store } = setup();
  const res = await call(h, 'POST', '/investigaciones', 'nuevo@connect.inc', INV);
  assert.equal(res.status, 201);
  assert.equal(store.inv[0].analista_qa, 'Nicole Velez');
  assert.equal(store.inv[0].email_analista, 'nuevo@connect.inc');
  assert.equal(store.inv[0].estado, 'Trabajada');
});
test('investigación inválida: analista, motivo, comentario corto, estrellas', async () => {
  const { h, store } = setup();
  const code = async (b) => (await (await call(h, 'POST', '/investigaciones', 'nuevo@connect.inc', { ...INV, ...b })).json()).error;
  assert.equal(await code({ analista_qa: 'Otra Persona' }), 'ANALISTA_NO_AUTORIZADO');
  assert.equal(await code({ motivo_principal: 'Inventado' }), 'MOTIVO_INVALIDO');
  assert.equal(await code({ comentarios: 'corto' }), 'COMENTARIO_CORTO');
  assert.equal(await code({ cal_servicio_nueva: 7 }), 'ESTRELLAS_INVALIDAS'); // escala 5
  assert.equal(await code({ pais: 'Chile' }), 'VALIDATION');
  assert.equal(store.inv.length, 0);
});
test('rutas: 404 y 405', async () => {
  const { h } = setup();
  assert.equal((await call(h, 'GET', '/nada')).status, 404);
  assert.equal((await call(h, 'POST', '/health')).status, 405);
});
