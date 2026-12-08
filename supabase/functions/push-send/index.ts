// MARMAR ustaxona — telefon bildirishnomalarini yuboruvchi (Web Push).
// Bazadagi trigger (pg_net) har bir hodisada {"q": navbat_id} yuboradi.
// Funksiya navbatdagi hodisani _push_claim orqali oladi (faqat service role),
// har bir qurilma uchun xabarni shifrlab Apple / Google push serverlariga joʻnatadi.
// VAPID kalitlari birinchi chaqiruvda shu yerda yaratiladi va bazada saqlanadi.
import { newVapidKeys, sendPush, type PrivateJwk, type Sub } from './webpush.ts';

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const SUBJECT = 'https://toshtarosh.uz';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function rpc(fn: string, args: Record<string, unknown>) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}

let KEYS: { pub: string; jwk: PrivateJwk } | null = null;
async function keys() {
  if (KEYS) return KEYS;
  let k = await rpc('_push_keys', {});
  if (!k || !k.jwk) {
    const n = await newVapidKeys();
    k = await rpc('_push_keys_init', { p_pub: n.pub, p_jwk: n.jwk }); // bir vaqtda ikki chaqiruv boʻlsa ham bitta kalit qoladi
  }
  KEYS = k;
  return k as { pub: string; jwk: PrivateJwk };
}

type Msg = { endpoint: string; sub: Sub; title: string; body: string; tag?: string; url?: string };

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method' });
  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { /* boʻsh */ }
  try {
    const k = await keys();
    if (b.init) return json(200, { pub: k.pub });
    const q = Number(b.q);
    if (!Number.isInteger(q) || q <= 0) return json(400, { error: 'q' });
    const r = await rpc('_push_claim', { p_q: q });
    const msgs: Msg[] = r?.msgs ?? [];
    const res = await Promise.all(msgs.map(async (m) => {
      try {
        const s = await sendPush(m.sub, { title: m.title, body: m.body, tag: m.tag || '', url: m.url || '' }, k.jwk, SUBJECT);
        return { endpoint: m.endpoint, status: s.status, err: s.text };
      } catch (e) {
        return { endpoint: m.endpoint, status: 0, err: String(e).slice(0, 300) };
      }
    }));
    if (res.length) await rpc('_push_result', { p_res: res });
    return json(200, {
      q, total: res.length, sent: res.filter((x) => x.status >= 200 && x.status < 300).length,
      failed: res.filter((x) => x.status < 200 || x.status >= 300).map((x) => ({ host: new URL(x.endpoint).host, status: x.status, err: x.err })),
      claimErr: r?.err ?? null,
    });
  } catch (e) {
    return json(500, { error: String(e).slice(0, 300) });
  }
});
