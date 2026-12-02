// Birinchi (bosh) administratorni yaratish. Faqat hali BIRORTA administrator
// bo'lmaganda ishlaydi — keyin har doim rad etadi. Email xati yuborilmaydi
// (hisob darhol tasdiqlangan holda yaratiladi).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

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
  const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { count } = await db.from('site_admins').select('user_id', { count: 'exact', head: true });
  if ((count ?? 1) > 0) return json(409, { error: 'EXISTS' });

  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { /* */ }
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  const full_name = String(b.full_name || '').trim().slice(0, 100);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { error: 'BAD_EMAIL' });
  if (password.length < 8) return json(400, { error: 'SHORT_PASSWORD' });

  const { data: cu, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
  if (error || !cu?.user) {
    return json(400, { error: /already|exists|registered/i.test(error?.message || '') ? 'EMAIL_TAKEN' : 'AUTH_ERROR' });
  }
  // poyga holatidan himoya: insert faqat jadval hali bo'sh bo'lsa muvaffaqiyatli bo'lishi kerak
  const { count: again } = await db.from('site_admins').select('user_id', { count: 'exact', head: true });
  if ((again ?? 1) > 0) { await db.auth.admin.deleteUser(cu.user.id); return json(409, { error: 'EXISTS' }); }
  const { error: e2 } = await db.from('site_admins').insert({ user_id: cu.user.id, email, full_name, role: 'super_admin', active: true });
  if (e2) { await db.auth.admin.deleteUser(cu.user.id); return json(500, { error: 'DB_ERROR' }); }
  await db.from('site_audit_log').insert({ user_id: cu.user.id, email, action: 'insert', entity: 'site_admins', entity_id: cu.user.id, after: { email, full_name, role: 'super_admin', first_admin: true } });
  return json(200, { ok: true });
});
