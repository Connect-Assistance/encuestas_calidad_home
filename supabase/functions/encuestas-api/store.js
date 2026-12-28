// Acceso a Supabase. SOLO la función Edge usa la clave de servicio; el navegador nunca habla con las tablas.
import { config } from '../_shared/config.js';
import { AppError } from '../_shared/errors.js';

function check({ data, error }) {
  if (error) throw new AppError('DB_ERROR', { status: 500, publicMessage: 'Error interno.' });
  return data;
}

export function createStore(client) {
  const db = () => client.schema(config.schema);
  const pub = () => client.schema('public');

  async function appId() {
    const [app] = check(await pub().from('apps').select('id').eq('slug', config.rbacAppSlug).limit(1));
    return app?.id ?? null;
  }
  async function permsOf(id, roleName) {
    const rows = check(await pub().from('role_permissions').select('page,feature').eq('app_id', id).eq('role', roleName).eq('allowed', true));
    return rows.map((p) => `${p.page}:${p.feature}`);
  }

  return {
    // ---- Roles (RBAC compartido). null = sin fila de rol explícita (entra como empleado). ----
    async getUserAccess(email) {
      const id = await appId();
      if (!id) return null;
      const [ur] = check(await pub().from('user_roles').select('role_id').eq('app_id', id).eq('user_email', email.toLowerCase()).eq('active', true).limit(1));
      if (!ur) return null;
      const [role] = check(await pub().from('roles').select('role_name').eq('id', ur.role_id).limit(1));
      return role ? { roleName: role.role_name, perms: await permsOf(id, role.role_name) } : null;
    },
    async getRolePerms(roleName) {
      const id = await appId();
      return id ? permsOf(id, roleName) : [];
    },

    // ---- Catálogos ----
    getMotivos: async () => check(await db().from('motivos').select('id,nombre,orden').eq('activo', true).order('orden').order('nombre')),
    getAnalistas: async () => check(await db().from('analistas_qa').select('id,nombre').eq('activo', true).order('nombre')),

    // ---- Investigaciones de QA ----
    insertInvestigacion: async (row) => check(await db().from('gestion_qa').insert(row).select('id,fecha_registro').single()),
    // Registro más reciente por país y PO (los más recientes primero; el cruce se queda con el primero de cada PO).
    async listInvestigaciones({ pais, desde, hasta, analista, limit = 3000 } = {}) {
      let q = db().from('gestion_qa').select('*').order('fecha_registro', { ascending: false }).limit(Math.min(limit, 5000));
      if (pais) q = q.eq('pais', pais);
      if (desde) q = q.gte('fecha_registro', desde);
      if (hasta) q = q.lte('fecha_registro', hasta);
      if (analista) q = q.eq('analista_qa', analista);
      return check(await q);
    },

    // ---- Bitácora de sesiones (solo adición: no existen update ni delete) ----
    async recordSession(row) { const { error } = await db().from('bitacora_sesiones').insert(row); return !error; },
    async getLogin(sesionId) {
      const rows = check(await db().from('bitacora_sesiones').select('email,ts').eq('sesion_id', sesionId).eq('evento', 'login').limit(1));
      return rows[0] || null;
    },
    async loginTimes(sesionIds) {
      if (!sesionIds.length) return {};
      const rows = check(await db().from('bitacora_sesiones').select('sesion_id,ts').eq('evento', 'login').in('sesion_id', sesionIds));
      return Object.fromEntries(rows.map((r) => [r.sesion_id, r.ts]));
    },
    async listBitacora({ desde, hasta, email, evento, limit = 500 } = {}) {
      let q = db().from('bitacora_sesiones').select('id,ts,email,nombre,evento,rol,sesion_id,motivo,ip,user_agent').order('ts', { ascending: false }).limit(Math.min(limit, 2000));
      if (desde) q = q.gte('ts', desde);
      if (hasta) q = q.lte('ts', hasta);
      if (email) q = q.eq('email', email.toLowerCase());
      if (evento) q = q.eq('evento', evento);
      return check(await q);
    },
  };
}
