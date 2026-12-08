import type { Consent } from './tracking';

// Yandex Metrika. Hisoblagich raqami admin panel → Sozlamalar → Analitika'da kiritiladi.
// Sayt bir sahifali (SPA) bo'lgani uchun har bir sahifa almashganda alohida "hit" yuboriladi.

type Ym = ((id: number, method: string, ...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global { interface Window { ym?: Ym } }

let loadedId = 0;
let lastUrl = '';

function load(id: number, webvisor: boolean) {
  if (loadedId) return;
  loadedId = id;
  // Yandex'ning rasmiy yuklash kodi (navbat + skript)
  const w = window;
  w.ym = w.ym || (function (...args: unknown[]) { (w.ym!.a = w.ym!.a || []).push(args); } as Ym);
  w.ym.l = Date.now();
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://mc.yandex.ru/metrika/tag.js?id=${id}`;
  document.head.appendChild(s);
  w.ym(id, 'init', { defer: true, clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor });
}

/**
 * Har bir sahifa ko'rilganda chaqiriladi.
 * Rozilik oynasi yoqilgan bo'lsa — mijoz "Roziman" demaguncha Metrika yuklanmaydi; "Yo'q" desa — umuman yuklanmaydi.
 */
export function metrikaHit(opts: { id: string; webvisor: boolean; banner: boolean; consent: Consent }) {
  const id = Number(String(opts.id || '').replace(/\D/g, ''));
  if (!id || opts.consent === 'no' || (opts.banner && opts.consent !== 'yes')) return;
  if (location.pathname.startsWith('/admin')) return;
  load(id, opts.webvisor);
  const url = location.href;
  if (url === lastUrl || !window.ym) return;
  window.ym(id, 'hit', url, { title: document.title, referer: lastUrl || document.referrer || undefined });
  lastUrl = url;
}

/** Maqsad (masalan, buyurtma yuborildi) — Metrika'da "JavaScript-событие" maqsadi sifatida sozlanadi */
export function metrikaGoal(name: string) {
  if (loadedId && window.ym) window.ym(loadedId, 'reachGoal', name);
}
