// API de Encuestas de Calidad. createHandler recibe sus dependencias (store, verify) para poder probarse sin red.
import { z } from 'zod';
import { config } from '../_shared/config.js';
import { AppError, badRequest, forbidden } from '../_shared/errors.js';
import { info, error as logError, safeError } from '../_shared/logger.js';
import { can, toAppRole } from '../_shared/roles.js';
import { PAISES, MIN_COMENTARIO, MAX_COMENTARIO, normaliza, estrellasValidas } from '../_shared/domain/investigacion.js';

const SesionId = z.string().uuid();
const Estrellas = z.number().int().min(1).max(10).nullish();
const InvestigacionSchema = z.object({
  po_number: z.string().trim().min(1).max(40),
  pais: z.enum(PAISES),
  escala: z.union([z.literal(5), z.literal(10)]),
  analista_qa: z.string().trim().min(1).max(120),
  motivo_principal: z.string().trim().min(1).max(200),
  comentarios: z.string().max(MAX_COMENTARIO),
  cal_servicio_orig: Estrellas, cal_servicio_nueva: Estrellas,
  cal_atencion_orig: Estrellas, cal_atencion_nueva: Estrellas,
  cal_recomendacion_orig: Estrellas, cal_recomendacion_nueva: Estrellas,
});
const SesionSchema = z.object({ sesion_id: SesionId });
const RechazoSchema = z.object({ motivo: z.enum(['DOMINIO', 'CORREO']) });

export function createHandler({ store, verify }) {
  const routes = [];
  const on = (method, path, fn, { auth = true } = {}) => routes.push({ method, path, fn, auth });

  const parse = async (req, schema) => {
    let raw;
    try { raw = await req.json(); } catch { throw badRequest('BAD_JSON', 'Cuerpo inválido.'); }
    const r = schema.safeParse(raw);
    if (!r.success) throw badRequest('VALIDATION', 'Datos inválidos.');
    return r.data;
  };
  const need = (user, perm) => { if (!can(user, perm)) throw forbidden(); };

  async function token(req) {
    const h = req.headers.get('authorization') || '';
    if (!h.startsWith('Bearer ')) throw new AppError('NO_TOKEN', { status: 401, publicMessage: 'Falta iniciar sesión.' });
    return verify(h.slice(7));
  }

  // Autenticación completa: firma + correo verificado + dominio + proveedor google. Todo se decide aquí, nunca en el navegador.
  async function authenticate(ctx) {
    const id = await token(ctx.req);
    if (!id.emailVerified || !id.domainOk || !id.providerOk) {
      throw new AppError('DOMAIN_NOT_ALLOWED', { status: 403, publicMessage: 'Cuenta no autorizada.' });
    }
    const access = await store.getUserAccess(id.email);
    const roleName = access?.roleName ?? config.defaultRole; // sin fila de rol = empleado
    if (!toAppRole(roleName)) throw forbidden('ROLE_UNKNOWN'); // rol desconocido: fail-closed
    const perms = access?.perms ?? (await store.getRolePerms(config.defaultRole));
    ctx.user = { email: id.email, name: id.name, sub: id.sub, roleName, appRole: toAppRole(roleName), perms };
  }

  const bitacora = (ctx, evento, extra = {}) => store.recordSession({
    evento, email: ctx.user?.email ?? extra.email, nombre: ctx.user?.name ?? null, rol: ctx.user?.roleName ?? null,
    sesion_id: extra.sesion_id ?? null, motivo: extra.motivo ?? null, ip: ctx.ip, user_agent: (ctx.userAgent || '').slice(0, 300) || null,
  });

  on('GET', '/health', async () => ({ ok: true, version: config.version }), { auth: false });

  on('GET', '/me', async (ctx) => ({ ok: true, user: { email: ctx.user.email, name: ctx.user.name, role: ctx.user.roleName, perms: ctx.user.perms } }));

  // ---- Bitácora de sesiones (requisito B del expediente). Marca de tiempo SIEMPRE del servidor. ----
  on('POST', '/session/login', async (ctx) => {
    const { sesion_id } = await parse(ctx.req, SesionSchema);
    if (!(await bitacora(ctx, 'login', { sesion_id }))) throw new AppError('TRAIL_FAILED', { status: 500, publicMessage: 'Error interno.' });
    return { ok: true };
  });
  on('POST', '/session/logout', async (ctx) => {
    const { sesion_id } = await parse(ctx.req, SesionSchema);
    await bitacora(ctx, 'logout_voluntario', { sesion_id });
    return { ok: true };
  });
  on('POST', '/session/expired', async (ctx) => {
    // El navegador avisa que su sesión anterior venció. Exige token vigente (el de la sesión nueva), nunca uno vencido.
    const { sesion_id } = await parse(ctx.req, SesionSchema);
    await bitacora(ctx, 'logout_vencimiento', { sesion_id });
    return { ok: true };
  });
  // Intento rechazado (cuenta fuera de @connect.inc o correo sin verificar): el token es válido pero la cuenta no.
  on('POST', '/session/rejected', async (ctx) => {
    const { motivo } = await parse(ctx.req, RechazoSchema);
    const id = await token(ctx.req);
    await store.recordSession({ evento: 'rechazado', email: id.email || 'desconocido', nombre: id.name, rol: null, sesion_id: null, motivo, ip: ctx.ip, user_agent: (ctx.userAgent || '').slice(0, 300) || null });
    return { ok: true };
  }, { auth: false });

  on('GET', '/audit-log', async (ctx) => {
    need(ctx.user, 'auditlog:view'); // solo Supervisión/Admin
    const q = ctx.query;
    const limit = Math.min(Number(q.get('limit')) || 500, 2000);
    const rows = await store.listBitacora({ desde: q.get('desde') || undefined, hasta: q.get('hasta') || undefined, email: q.get('email') || undefined, evento: q.get('evento') || undefined, limit });
    const logins = await store.loginTimes([...new Set(rows.filter((r) => r.evento.startsWith('logout') && r.sesion_id).map((r) => r.sesion_id))]);
    const out = rows.map((r) => {
      const ini = logins[r.sesion_id];
      const dur = r.evento.startsWith('logout') && ini ? Math.max(0, Math.round((new Date(r.ts) - new Date(ini)) / 1000)) : null;
      return { ...r, duracion_seg: dur };
    });
    return { ok: true, timezone: 'America/Puerto_Rico', events: out };
  });

  // ---- Catálogos ----
  on('GET', '/catalog/motivos', async (ctx) => { need(ctx.user, 'worklist:view'); return { ok: true, motivos: await store.getMotivos() }; });
  on('GET', '/catalog/analistas', async (ctx) => { need(ctx.user, 'worklist:view'); return { ok: true, analistas: await store.getAnalistas() }; });

  // ---- Registrar una investigación de QA (reglas del expediente 2.4) ----
  on('POST', '/investigaciones', async (ctx) => {
    need(ctx.user, 'worklist:work');
    const d = await parse(ctx.req, InvestigacionSchema);
    const analistas = await store.getAnalistas();
    const autorizado = analistas.find((a) => normaliza(a.nombre) === normaliza(d.analista_qa));
    if (!autorizado) throw badRequest('ANALISTA_NO_AUTORIZADO', 'El analista no está autorizado.');
    const motivos = await store.getMotivos();
    if (!motivos.some((m) => normaliza(m.nombre) === normaliza(d.motivo_principal))) throw badRequest('MOTIVO_INVALIDO', 'El motivo no existe en el catálogo.');
    if (String(d.comentarios).trim().length < MIN_COMENTARIO) throw badRequest('COMENTARIO_CORTO', `El comentario debe tener al menos ${MIN_COMENTARIO} caracteres.`);
    for (const k of ['servicio', 'atencion', 'recomendacion']) {
      if (!estrellasValidas(d[`cal_${k}_nueva`], d.escala)) throw badRequest('ESTRELLAS_INVALIDAS', `Las estrellas deben ser enteros entre 1 y ${d.escala}.`);
    }
    // PENDIENTE (requiere BigQuery): confirmar que el PO existe en la vista del país con consulta parametrizada.
    const row = await store.insertInvestigacion({ ...d, analista_qa: autorizado.nombre, motivo_principal: d.motivo_principal.trim(), comentarios: d.comentarios.trim(), email_analista: ctx.user.email, estado: 'Trabajada' });
    info('investigacion_guardada', { pais: d.pais, id: row.id });
    return { status: 201, ok: true, id: row.id, fecha_registro: row.fecha_registro };
  });

  // ---- Despacho ----
  const origin = (req) => { const o = req.headers.get('origin'); return o && config.allowedOrigins.includes(o) ? o : null; };
  const withCors = (res, req) => {
    const o = origin(req);
    if (o) { res.headers.set('access-control-allow-origin', o); res.headers.set('vary', 'Origin'); }
    res.headers.set('cache-control', 'no-store');
    res.headers.set('x-content-type-options', 'nosniff');
    return res;
  };
  const json = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

  return async function handle(req) {
    if (req.method === 'OPTIONS') {
      const res = new Response(null, { status: 204 });
      res.headers.set('access-control-allow-methods', 'GET,POST,OPTIONS');
      res.headers.set('access-control-allow-headers', 'authorization,content-type');
      res.headers.set('access-control-max-age', '600');
      return withCors(res, req);
    }
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/functions\/v1/, '').replace(/^\/encuestas-api(?=\/|$)/, '').replace(/\/+$/, '') || '/';
    const ctx = { req, query: url.searchParams, user: null, ip: (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || null, userAgent: req.headers.get('user-agent') };
    try {
      const same = routes.filter((r) => r.path === path);
      if (!same.length) return withCors(json(404, { ok: false, error: 'NOT_FOUND' }), req);
      const route = same.find((r) => r.method === req.method);
      if (!route) return withCors(json(405, { ok: false, error: 'METHOD_NOT_ALLOWED' }), req);
      if (route.auth) await authenticate(ctx);
      const { status = 200, ...data } = await route.fn(ctx);
      return withCors(json(status, data), req);
    } catch (err) {
      if (err instanceof AppError) {
        if (ctx.user && err.status === 403) await bitacora(ctx, 'rechazado', { motivo: err.code }).catch(() => {});
        return withCors(json(err.status, { ok: false, error: err.code, message: err.publicMessage }), req);
      }
      logError('unhandled', safeError(err));
      return withCors(json(500, { ok: false, error: 'INTERNAL', message: 'Error interno.' }), req);
    }
  };
}
