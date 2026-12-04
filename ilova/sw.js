// MARMAR ilovasi — service worker
// Sahifa: tarmoq birinchi (offline bo'lsa saqlangan nusxa).
// Yig'ilgan fayllar (assets) va rasmlar: kesh birinchi.
// Supabase ma'lumotlari (GET): tarmoq birinchi, offline bo'lsa oxirgi saqlangan javob.
const V = 'marmar-ilova-v2';
const SHELL = './';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.add(SHELL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => { if (res && res.ok) { const c = res.clone(); caches.open(V).then((cc) => cc.put(req, c)); } return res; };

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => put(SHELL, res)).catch(() => caches.match(SHELL)));
    return;
  }
  const isAsset = /\/assets\/.+\.(js|css|woff2?)$/.test(u.pathname) || u.hostname.endsWith('fonts.gstatic.com');
  const isImage = r.destination === 'image' || u.pathname.includes('/storage/v1/object/public/');
  if (isAsset || isImage) {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => put(r, res))));
    return;
  }
  if (u.pathname.startsWith('/rest/v1/site_') || u.hostname.endsWith('fonts.googleapis.com')) {
    e.respondWith(fetch(r).then((res) => put(r, res)).catch(() => caches.match(r)));
  }
});
