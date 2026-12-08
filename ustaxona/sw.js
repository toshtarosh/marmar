/* MARMAR ustaxona — telefon bildirishnomalari uchun service worker.
   Hech narsani keshlamaydi: faqat push xabarni koʻrsatadi va bosilganda dasturni ochadi. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  const o = { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', lang: 'uz', data: { url: d.url || '' } };
  if (d.tag) { o.tag = d.tag; o.renotify = true; }
  e.waitUntil(self.registration.showNotification(d.title || 'MARMAR', o));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const raw = String((e.notification.data && e.notification.data.url) || '');
  let go = '';
  try { go = new URLSearchParams(raw.replace(/^\?/, '')).get('go') || ''; } catch (x) { /* */ }
  const url = new URL('./' + (go ? '?go=' + encodeURIComponent(go) : ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) {
      if (w.url.indexOf(self.registration.scope) === 0 && 'focus' in w) { w.postMessage({ go }); return w.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
