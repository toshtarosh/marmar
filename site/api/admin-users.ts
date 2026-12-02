// Administratorlarni yaratish / parolini tiklash / o'chirish.
// Faqat SUPER ADMIN chaqira oladi. Service Role Key faqat serverda.
import { SUPABASE_URL, configured, readJson, send, serviceFetch } from './_supabase.js';

const ROLES = ['super_admin', 'content_manager', 'order_manager', 'analytics_viewer'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function caller(req: any): Promise<{ id: string; email: string } | null> {
  const auth = String(req.headers?.authorization || '');
  if (!auth.startsWith('Bearer ')) return null;
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { Authorization: auth, apikey: process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '' },
  });
  if (!r.ok) return null;
  const u: any = await r.json();
  if (!u?.id) return null;
  const a = await serviceFetch(`/rest/v1/site_admins?user_id=eq.${u.id}&active=eq.true&role=eq.super_admin&select=user_id,email`);
  if (!a.ok || !Array.isArray(a.data) || !a.data.length) return null;
  return { id: u.id, email: a.data[0].email };
}

async function audit(by: { id: string; email: string }, action: string, entityId: string, after: unknown) {
  await serviceFetch('/rest/v1/site_audit_log', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: { user_id: by.id, email: by.email, action, entity: 'site_admins', entity_id: entityId, after },
  });
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!configured()) return send(res, 500, { error: 'SERVER_NOT_CONFIGURED' });
  const me = await caller(req);
  if (!me) return send(res, 403, { error: 'ROLE' });
  const b = await readJson(req);

  if (b.action === 'create') {
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const full_name = String(b.full_name || '').trim().slice(0, 100);
    const role = String(b.role || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 400, { error: 'BAD_EMAIL' });
    if (password.length < 8) return send(res, 400, { error: 'SHORT_PASSWORD' });
    if (!ROLES.includes(role)) return send(res, 400, { error: 'BAD_ROLE' });

    const u = await serviceFetch('/auth/v1/admin/users', {
      method: 'POST',
      body: { email, password, email_confirm: true, user_metadata: { full_name } },
    });
    if (!u.ok) {
      const msg = String(u.data?.msg || u.data?.message || u.data?.error_description || '');
      return send(res, 400, { error: /already|exists|registered/i.test(msg) ? 'EMAIL_TAKEN' : 'AUTH_ERROR', detail: msg });
    }
    const id = u.data?.id || u.data?.user?.id;
    const ins = await serviceFetch('/rest/v1/site_admins', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: { user_id: id, email, full_name, role, active: true, created_by: me.id },
    });
    if (!ins.ok) return send(res, 500, { error: 'DB_ERROR' });
    await audit(me, 'insert', id, { email, full_name, role });
    return send(res, 200, { ok: true, user: Array.isArray(ins.data) ? ins.data[0] : ins.data });
  }

  if (b.action === 'reset_password') {
    const id = String(b.user_id || '');
    const password = String(b.password || '');
    if (!UUID.test(id)) return send(res, 400, { error: 'BAD_ID' });
    if (password.length < 8) return send(res, 400, { error: 'SHORT_PASSWORD' });
    const chk = await serviceFetch(`/rest/v1/site_admins?user_id=eq.${id}&select=user_id`);
    if (!chk.ok || !chk.data?.length) return send(res, 404, { error: 'NOT_FOUND' });
    const u = await serviceFetch(`/auth/v1/admin/users/${id}`, { method: 'PUT', body: { password } });
    if (!u.ok) return send(res, 400, { error: 'AUTH_ERROR' });
    await audit(me, 'reset_password', id, null);
    return send(res, 200, { ok: true });
  }

  if (b.action === 'delete') {
    const id = String(b.user_id || '');
    if (!UUID.test(id)) return send(res, 400, { error: 'BAD_ID' });
    if (id === me.id) return send(res, 400, { error: 'SELF' });
    const chk = await serviceFetch(`/rest/v1/site_admins?user_id=eq.${id}&select=user_id,email,role`);
    if (!chk.ok || !chk.data?.length) return send(res, 404, { error: 'NOT_FOUND' });
    const d = await serviceFetch(`/auth/v1/admin/users/${id}`, { method: 'DELETE' });
    if (!d.ok) return send(res, 400, { error: 'AUTH_ERROR' });
    await audit(me, 'delete', id, chk.data[0]);
    return send(res, 200, { ok: true });
  }

  return send(res, 400, { error: 'BAD_ACTION' });
}
