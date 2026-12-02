// Vercel funksiyasi: tashrifchining mamlakat/shahrini Vercel'ning IP-geolokatsiya
// sarlavhalaridan olib, Supabase'dagi `site-track` funksiyasiga uzatadi.
// IP manzilning o'zi uzatilmaydi va saqlanmaydi. Maxfiy kalit kerak emas.

const SUPABASE_URL = (process.env.VITE_SUPABASE_URL || 'https://mjhthzxdctpdpsgpkawe.supabase.co').replace(/\/+$/, '');

function h(req, name) {
  const v = req.headers && req.headers[name];
  return Array.isArray(v) ? String(v[0] || '') : String(v || '');
}

function readBody(req) {
  if (typeof req.body === 'string') return Promise.resolve(req.body);
  if (req.body && typeof req.body === 'object') return Promise.resolve(JSON.stringify(req.body));
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 16000) req.destroy(); });
    req.on('end', () => resolve(raw));
    req.on('error', () => resolve(''));
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  const body = await readBody(req);
  try {
    const r = await fetch(SUPABASE_URL + '/functions/v1/site-track', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-geo-country': h(req, 'x-vercel-ip-country'),
        'x-geo-city': h(req, 'x-vercel-ip-city'),
        'x-visitor-ua': h(req, 'user-agent'),
      },
      body,
    });
    res.statusCode = r.status === 204 ? 204 : r.ok ? 200 : 502;
  } catch (e) {
    res.statusCode = 502;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.end();
};
