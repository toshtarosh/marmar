// Tashrifni qayd qilish. Mamlakat/shahar Vercel'ning IP geolokatsiya
// sarlavhalaridan olinadi. IP manzilning o'zi hech qayerga saqlanmaydi.
import { configured, readJson, send, serviceFetch } from './_supabase.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOT = /bot|crawler|spider|crawling|preview|facebookexternalhit|telegrambot|whatsapp|slurp|lighthouse|headless/i;

function parseUA(ua: string) {
  const isTablet = /ipad|tablet|(android(?!.*mobile))|kindle|silk/i.test(ua) || (/macintosh/i.test(ua) && /mobile/i.test(ua));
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

function header(req: any, name: string): string {
  const v = req.headers?.[name];
  return Array.isArray(v) ? String(v[0] || '') : String(v || '');
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!configured()) return send(res, 204, {});
  const ua = header(req, 'user-agent');
  if (!ua || BOT.test(ua)) return send(res, 204, {});

  const b = await readJson(req);
  if (!UUID.test(String(b.visitor_id || '')) || !UUID.test(String(b.session_id || ''))) return send(res, 400, { error: 'id' });
  const t = b.t === 'ping' ? 'ping' : 'view';

  let city = header(req, 'x-vercel-ip-city');
  try { city = decodeURIComponent(city); } catch { /* bo'sh qoldiramiz */ }
  const country = (header(req, 'x-vercel-ip-country') || header(req, 'cf-ipcountry') || '').toUpperCase().slice(0, 2) || null;

  const payload = {
    t,
    visitor_id: b.visitor_id,
    session_id: b.session_id,
    path: String(b.path || '/').slice(0, 300),
    product_id: UUID.test(String(b.product_id || '')) ? b.product_id : null,
    source: String(b.source || 'direct').slice(0, 40),
    referrer: b.referrer ? String(b.referrer).slice(0, 300) : null,
    lang: b.lang === 'ru' ? 'ru' : 'uz',
    active_sec: Math.max(0, Math.min(120, Math.round(Number(b.active_sec) || 0))),
    country,
    city: city || null,
    ...parseUA(ua),
  };

  const r = await serviceFetch('/rest/v1/rpc/site_track', { method: 'POST', body: { p: payload } });
  return send(res, r.ok ? 200 : 500, r.ok ? { ok: true } : { error: 'db' });
}
