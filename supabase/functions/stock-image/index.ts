// Ichki dastur (Ombor) uchun mahsulot rasmini yuklash.
// Ichki dastur Supabase Auth ishlatmaydi — o'z sessiya tokeni bor. Shuning uchun rasm
// to'g'ridan-to'g'ri omborga yozilmaydi: shu funksiya tokenni _me() orqali tekshiradi
// (faqat admin), keyin rasmni site-media/product/stock/ ga yuklab, ochiq havolani qaytaradi.
// Service Role Key faqat Supabase ichida (SUPABASE_SERVICE_ROLE_KEY) — tashqariga chiqmaydi.

const URL_ = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '');
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const BUCKET = 'site-media';
const MAX = 5 * 1024 * 1024;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function sniff(a: Uint8Array): string | null {
  if (a.length > 3 && a[0] === 0xff && a[1] === 0xd8 && a[2] === 0xff) return 'image/jpeg';
  if (a.length > 8 && a[0] === 0x89 && a[1] === 0x50 && a[2] === 0x4e && a[3] === 0x47) return 'image/png';
  if (a.length > 12 && a[0] === 0x52 && a[1] === 0x49 && a[2] === 0x46 && a[3] === 0x46 &&
      a[8] === 0x57 && a[9] === 0x45 && a[10] === 0x42 && a[11] === 0x50) return 'image/webp';
  return null;
}
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ message: 'METHOD' }, 405);
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await req.text()); } catch { return json({ message: 'BAD' }, 400); }
  const token = String(b.token || '');
  if (!/^[0-9a-f]{20,100}$/.test(token)) return json({ message: 'AUTH' }, 401);

  // 1) kim yuklayapti — faqat admin
  const me = await fetch(`${URL_}/rest/v1/rpc/_me`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_token: token }),
  });
  if (!me.ok) return json({ message: 'AUTH' }, 401);
  const u = await me.json().catch(() => null) as Record<string, unknown> | null;
  if (!u || u.role !== 'admin') return json({ message: 'ROLE' }, 403);

  // 2) rasm
  let bytes: Uint8Array;
  try {
    const bin = atob(String(b.data || ''));
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch { return json({ message: 'BAD' }, 400); }
  if (!bytes.length) return json({ message: 'EMPTY' }, 400);
  if (bytes.length > MAX) return json({ message: 'TOO_BIG' }, 413);
  const mime = sniff(bytes);
  if (!mime) return json({ message: 'NOT_IMAGE' }, 415);

  // 3) yuklash
  const y = new Date().getUTCFullYear();
  const path = `product/stock/${y}/${crypto.randomUUID()}.${EXT[mime]}`;
  const up = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${path}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': mime, 'Cache-Control': 'max-age=31536000', 'x-upsert': 'false' },
    body: bytes,
  });
  if (!up.ok) return json({ message: 'UPLOAD', detail: (await up.text()).slice(0, 200) }, 500);
  return json({ url: `${URL_}/storage/v1/object/public/${BUCKET}/${path}` });
});
