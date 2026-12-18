import type { Consent } from './tracking';
import { metrikaGoal } from './metrika';

// Google Analytics 4 va Google Tag Manager + umumiy hodisalar (buyurtma, qo'ng'iroq, Telegram).
// Identifikatorlar admin panel → Sozlamalar → Analitika'da kiritiladi; bo'sh bo'lsa hech narsa yuklanmaydi.
//
// Takroriy hisobning oldini olish (dedup) qoidalari:
//  1) GTM raqami kiritilgan bo'lsa, GA4 sayt kodidan to'g'ridan-to'g'ri yuklanmaydi: GA4 tegi GTM ichida
//     sozlanadi. Ikkalasi birga yuklansa, har bir tashrif va hodisa ikki marta hisoblanadi.
//  2) Yandex Metrika faqat sayt kodidan yuklanadi (metrika.ts) — GTM ichiga Metrika tegi qo'shilmasin.
//  3) Sahifa ko'rilishi har bir manzil uchun bir marta yuboriladi (bir xil URL ketma-ket qayta yuborilmaydi).
//  4) Bir xil hodisa (nom + kalit) 2 soniya ichida qayta yuborilmaydi (tugmani ikki marta bosish).
//  5) Buyurtma (generate_lead) faqat server yangi buyurtma deb javob berganda yuboriladi; buyurtma raqami event_id.

type Gtag = (...args: unknown[]) => void;
declare global { interface Window { dataLayer?: unknown[]; gtag?: Gtag } }

export const GA4_RE = /^G-[A-Z0-9]{4,15}$/;
export const GTM_RE = /^GTM-[A-Z0-9]{4,10}$/;

export type LeadEvent = 'generate_lead' | 'click_phone' | 'click_telegram';
/** Metrika'dagi "JavaScript-событие" maqsadlari nomi (order — avvaldan mavjud maqsad, nomi o'zgarmagan) */
const METRIKA_GOAL: Record<LeadEvent, string> = { generate_lead: 'order', click_phone: 'phone', click_telegram: 'telegram' };
const DEDUP_MS = 2000;

let mode: '' | 'gtm' | 'ga4' = '';
let lastUrl = '';
let clicksOn = false;
const recent = new Map<string, number>();

const norm = (v: string | undefined) => String(v || '').trim().toUpperCase();

/** Rozilik oynasi yoqilgan bo'lsa — faqat "Roziman"dan keyin; "Yo'q" bo'lsa — hech qachon. */
export function analyticsAllowed(banner: boolean, consent: Consent) {
  return consent !== 'no' && (!banner || consent === 'yes');
}

function addScript(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function load(ga4: string, gtm: string) {
  if (mode) return;
  window.dataLayer = window.dataLayer || [];
  if (gtm) {
    mode = 'gtm';
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    addScript(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
  } else {
    mode = 'ga4';
    // Google'ning rasmiy gtag navbati: dataLayer'ga aynan `arguments` obyekti yoziladi
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    // sahifa ko'rilishini o'zimiz yuboramiz (SPA: sarlavha yangilangach) — avtomatik birinchi hit o'chiq
    window.gtag('config', ga4, { send_page_view: false });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
  }
}

/** Har bir sahifa ko'rilganda chaqiriladi (Metrika'dagi metrikaHit bilan bir vaqtda). */
export function googleHit(opts: { ga4: string; gtm: string; banner: boolean; consent: Consent }) {
  const ga4 = GA4_RE.test(norm(opts.ga4)) ? norm(opts.ga4) : '';
  const gtm = GTM_RE.test(norm(opts.gtm)) ? norm(opts.gtm) : '';
  if (!ga4 && !gtm) return;
  if (!analyticsAllowed(opts.banner, opts.consent)) return;
  if (location.pathname.startsWith('/admin')) return;
  load(ga4, gtm);
  const url = location.href;
  if (url === lastUrl) return;
  const p = { page_location: url, page_title: document.title, page_referrer: lastUrl || document.referrer || undefined };
  if (mode === 'gtm') window.dataLayer!.push({ event: 'virtual_page_view', ...p });
  else window.gtag!('event', 'page_view', p);
  lastUrl = url;
}

/** Konversiya hodisasi: GA4/GTM'ga va Metrika maqsadiga bir marta yuboriladi. */
export function trackEvent(name: LeadEvent, params: Record<string, unknown> = {}, key = '') {
  const k = `${name}|${key}`;
  const now = Date.now();
  if ((recent.get(k) || 0) > now - DEDUP_MS) return;
  recent.set(k, now);
  if (mode === 'gtm') window.dataLayer!.push({ event: name, ...params });
  else if (mode === 'ga4') window.gtag!('event', name, params);
  metrikaGoal(METRIKA_GOAL[name]);
}

/** Telefon (tel:) va Telegram (t.me) havolalarini bosishni butun sayt bo'ylab bitta tinglovchi bilan kuzatish. */
export function installClickTracking() {
  if (clicksOn) return;
  clicksOn = true;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href]');
    if (!a || location.pathname.startsWith('/admin')) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('tel:')) trackEvent('click_phone', { link_url: href }, href);
    else if (/^https?:\/\/(t\.me|telegram\.me)\//i.test(href)) trackEvent('click_telegram', { link_url: href }, href);
  }, { capture: true });
}
