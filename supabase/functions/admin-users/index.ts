// Administratorlarni yaratish / parolini tiklash / o'chirish.
// Faqat faol SUPER ADMIN chaqira oladi. Service Role Key faqat Supabase ichida.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const ROLES = ['super_admin', 'content_manager', 'order_manager', 'analytics_viewer'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { error: 'method' });

  const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
  const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: ud } = await admin.auth.getUser(jwt);
  const uid = ud?.user?.id;
  if (!uid) return json(403, { error: 'ROLE' });
  const { data: me } = await admin.from('site_admins').select('user_id,email').eq('user_id', uid).eq('active', true).eq('role', 'super_admin').maybeSingle();
  if (!me) return json(403, { error: 'ROLE' });

  const audit = (action: string, entityId: string, after: unknown) =>
    admin.from('site_audit_log').insert({ user_id: uid, email: me.email, action, entity: 'site_admins', entity_id: entityId, after });

  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { /* */ }

  if (b.action === 'create') {
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const full_name = String(b.full_name || '').trim().slice(0, 100);
    const role = String(b.role || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'BAD_EMAIL' });
    if (password.length < 8) return json(400, { error: 'SHORT_PASSWORD' });
    if (!ROLES.includes(role)) return json(400, { error: 'BAD_ROLE' });
    const { data: cu, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
    if (error || !cu?.user) {
      return json(400, { error: /already|exists|registered/i.test(error?.message || '') ? 'EMAIL_TAKEN' : 'AUTH_ERROR', detail: error?.message });
    }
    const { error: e2 } = await admin.from('site_admins').insert({ user_id: cu.user.id, email, full_name, role, active: true, created_by: uid });
    if (e2) return json(500, { error: 'DB_ERROR', detail: e2.message });
    await audit('insert', cu.user.id, { email, full_name, role });
    return json(200, { ok: true });
  }

  if (b.action === 'reset_password') {
    const id = String(b.user_id || '');
    const password = String(b.password || '');
    if (!UUID.test(id)) return json(400, { error: 'BAD_ID' });
    if (password.length < 8) return json(400, { error: 'SHORT_PASSWORD' });
    const { data: t } = await admin.from('site_admins').select('user_id').eq('user_id', id).maybeSingle();
    if (!t) return json(404, { error: 'NOT_FOUND' });
    const { error } = await admin.auth.admin.updateUserById(id, { password });
    if (error) return json(400, { error: 'AUTH_ERROR' });
    await audit('reset_password', id, null);
    return json(200, { ok: true });
  }

  if (b.action === 'delete') {
    const id = String(b.user_id || '');
    if (!UUID.test(id)) return json(400, { error: 'BAD_ID' });
    if (id === uid) return json(400, { error: 'SELF' });
    const { data: t } = await admin.from('site_admins').select('user_id,email,role').eq('user_id', id).maybeSingle();
    if (!t) return json(404, { error: 'NOT_FOUND' });
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) return json(400, { error: 'AUTH_ERROR' });
    await audit('delete', id, t);
    return json(200, { ok: true });
  }

  return json(400, { error: 'BAD_ACTION' });
});
