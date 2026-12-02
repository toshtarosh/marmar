// Maxsus tashrif kuzatuvi. Shaxsni aniqlamaydi: faqat tasodifiy ID,
// sahifa, manba va faol vaqt. Mamlakat serverda IP orqali aniqlanadi,
// IP manzil esa saqlanmaydi.

export type Consent = 'unset' | 'yes' | 'no';

const CONSENT_KEY = 'marmar_consent';
const VID_KEY = 'marmar_vid';
const SID_KEY = 'marmar_sid';
const SESSION_GAP_MS = 30 * 60 * 1000;

let enabled = true;
let lastPath = '';
let activeSince = Date.now();
let accumulated = 0;
let timer: number | undefined;

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getConsent(): Consent {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'yes' || v === 'no' ? v : 'unset';
  } catch { return 'unset'; }
}

export function setConsent(c: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, c);
    if (c === 'yes') {
      // sessiya ID sini doimiy ID ga aylantiramiz
      const s = sessionStorage.getItem(VID_KEY);
      if (s && !localStorage.getItem(VID_KEY)) localStorage.setItem(VID_KEY, s);
    }
    if (c === 'no') { localStorage.removeItem(VID_KEY); sessionStorage.removeItem(VID_KEY); }
  } catch { /* */ }
}

/** Rozilik bo'lsa — doimiy ID; hali tanlanmagan bo'lsa — faqat shu oyna uchun ID. */
export function visitorId(): string | null {
  const c = getConsent();
  if (c === 'no') return null;
  try {
    const store = c === 'yes' ? localStorage : sessionStorage;
    let v = store.getItem(VID_KEY);
    if (!v) { v = uuid(); store.setItem(VID_KEY, v); }
    return v;
  } catch { return null; }
}

export function sessionId(): string {
  try {
    const raw = sessionStorage.getItem(SID_KEY);
    if (raw) {
      const [id, ts] = raw.split('|');
      if (id && Date.now() - Number(ts) < SESSION_GAP_MS) {
        sessionStorage.setItem(SID_KEY, `${id}|${Date.now()}`);
        return id;
      }
    }
    const id = uuid();
    sessionStorage.setItem(SID_KEY, `${id}|${Date.now()}`);
    return id;
  } catch { return uuid(); }
}

export function detectSource(): string {
  try {
    const q = new URLSearchParams(location.search);
    const utm = (q.get('utm_source') || '').toLowerCase();
    if (utm) return utm.slice(0, 40);
    const ua = navigator.userAgent;
    if (/telegram/i.test(ua)) return 'telegram';
    if (/instagram/i.test(ua)) return 'instagram';
    if (/fban|fbav/i.test(ua)) return 'facebook';
    const ref = document.referrer;
    if (!ref) return 'direct';
    const h = new URL(ref).hostname.replace(/^www\./, '');
    if (h === location.hostname) return 'direct';
    if (/google\./.test(h)) return 'google';
    if (/yandex\./.test(h)) return 'yandex';
    if (/t\.me|telegram/.test(h)) return 'telegram';
    if (/instagram/.test(h)) return 'instagram';
    if (/facebook|fb\.com/.test(h)) return 'facebook';
    if (/youtube|youtu\.be/.test(h)) return 'youtube';
    if (/bing\./.test(h)) return 'bing';
    return h.slice(0, 40);
  } catch { return 'direct'; }
}

function send(body: Record<string, unknown>, beacon = false) {
  const json = JSON.stringify(body);
  try {
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon('/api/track', new Blob([json], { type: 'application/json' }));
      return;
    }
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json, keepalive: true }).catch(() => {});
  } catch { /* */ }
}

let sourceOnce: string | null = null;

function flushPing(beacon = false) {
  if (!enabled || !lastPath) return;
  const vid = visitorId();
  if (!vid) return;
  if (document.visibilityState === 'visible') { accumulated += Date.now() - activeSince; activeSince = Date.now(); }
  const sec = Math.round(accumulated / 1000);
  if (sec < 1) return;
  accumulated = 0;
  send({ t: 'ping', visitor_id: vid, session_id: sessionId(), path: lastPath, active_sec: sec }, beacon);
}

export function setTrackingEnabled(v: boolean) { enabled = v; }

export function trackPage(path: string, productId?: string, lang?: string) {
  if (!enabled || path.startsWith('/admin')) return;
  const vid = visitorId();
  if (!vid) return;
  flushPing();
  lastPath = path;
  activeSince = Date.now();
  accumulated = 0;
  if (sourceOnce === null) sourceOnce = detectSource();
  send({
    t: 'view', visitor_id: vid, session_id: sessionId(), path, product_id: productId || null,
    source: sourceOnce, referrer: document.referrer || null, lang,
  });
  if (timer === undefined) {
    timer = window.setInterval(() => { if (document.visibilityState === 'visible') flushPing(); }, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { accumulated += Date.now() - activeSince; flushPing(true); }
      else activeSince = Date.now();
    });
  }
}

export function trackingIds(): { visitor_id: string | null; session_id: string } {
  return { visitor_id: visitorId(), session_id: sessionId() };
}
