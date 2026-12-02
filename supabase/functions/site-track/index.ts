// Tashrifni yozish. Vercel'dagi /api/track mamlakat/shaharni (IP geolokatsiya
// sarlavhalaridan) qo'shib shu yerga yuboradi. IP manzil hech qayerga saqlanmaydi.
// Service Role Key Supabase ichida (SUPABASE_SERVICE_ROLE_KEY) — tashqariga chiqmaydi.

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|telegrambot|whatsapp|slurp|lighthouse|headless/i;

function parseUA(ua: string) {
  const isTablet = /ipad|tablet|(android(?!.*mobile))|kindle|silk/i.test(ua);
  const isMobile = !isTablet && /mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua);
  const device = isTablet ? 'tablet' : isMobile ? 'mobile' : 'desktop';
  let os = 'Other';
  if (/windows nt/i.test(ua)) os = 'Windows';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/cros/i.test(ua)) os = 'ChromeOS';
  else if (/linux/i.test(ua)) os = 'Linux';
  let browser = 'Other';
  if (/yabrowser/i.test(ua)) browser = 'Yandex';
  else if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/samsungbrowser/i.test(ua)) browser = 'Samsung';
  else if (/telegram/i.test(ua)) browser = 'Telegram';
  else if (/instagram/i.test(ua)) browser = 'Instagram';
  else if (/fbav|fban/i.test(ua)) browser = 'Facebook';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua)) browser = 'Safari';
  return { device, os, browser };
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-geo-country, x-geo-city, x-visitor-ua',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return new Response('method', { status: 405, headers: cors });
  const ua = req.headers.get('x-visitor-ua') || req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204, headers: cors });

  let b: Record<string, unknown> = {};
  try { b = JSON.parse(await req.text()); } catch { /* bo'sh */ }
  if (!UUID.test(String(b.visitor_id || '')) || !UUID.test(String(b.session_id || ''))) {
    return new Response('id', { status: 400, headers: cors });
  }
  // 1) Vercel IP-geo sarlavhasi, 2) Cloudflare, 3) brauzer vaqt mintaqasi bo'yicha taxmin
  const country = (req.headers.get('x-geo-country') || req.headers.get('cf-ipcountry') || String(b.tz_country || '')).toUpperCase().slice(0, 2);
  let city = req.headers.get('x-geo-city') || '';
  try { city = decodeURIComponent(city); } catch { /* */ }

  const p = {
    t: b.t === 'ping' ? 'ping' : 'view',
    visitor_id: b.visitor_id,
    session_id: b.session_id,
    path: String(b.path || '/').slice(0, 300),
    product_id: UUID.test(String(b.product_id || '')) ? b.product_id : null,
    source: String(b.source || 'direct').slice(0, 40),
    referrer: b.referrer ? String(b.referrer).slice(0, 300) : null,
    lang: b.lang === 'ru' ? 'ru' : 'uz',
    active_sec: Math.max(0, Math.min(120, Math.round(Number(b.active_sec) || 0))),
    country: /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null,
    city: city ? city.slice(0, 80) : null,
    ...parseUA(ua),
  };

  const r = await fetch(`${URL_}/rest/v1/rpc/site_track`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p }),
  });
  return new Response(JSON.stringify({ ok: r.ok }), { status: r.ok ? 200 : 500, headers: { ...cors, 'Content-Type': 'application/json' } });
});
