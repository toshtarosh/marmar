// Til manzilda turadi: o'zbekcha — /katalog, ruscha — /ru/katalog, o'zbekcha kirill — /uz-cyrl/katalog
// (faqat src/seo/cyr.js dagi CYR_ROUTES sahifalari). Qidiruv tizimlari har birini alohida sahifa sifatida ko'radi (hreflang).
import type { Lang } from './types';
import { cyrHref, isCyrPath, isCyrRoute, stripCyr } from '../seo/cyr.js';

/** sahifa kirill yozuvida ochilganmi (/uz-cyrl/...). Yozuv almashtirilganda sahifa qayta yuklanadi — qiymat o'zgarmaydi */
export const CYR_MODE = typeof location !== 'undefined' && isCyrPath(location.pathname);

export const isRuPath = (p: string = location.pathname) => /^\/ru(\/|$)/.test(p);
/** /ru/katalog -> /katalog, /uz-cyrl/katalog -> /katalog, /ru -> / */
export const stripLang = (p: string) => p.replace(/^\/(ru|uz-cyrl)(?=\/|$)/, '') || '/';
/** Shu sahifaning boshqa tildagi manzili (yo'l + so'rov + #) */
export function langUrl(l: Lang, path: string = location.pathname, rest: string = location.search + location.hash): string {
  const p = stripLang(path);
  return (l === 'ru' ? '/ru' + (p === '/' ? '/' : p) : p) + rest;
}
/** Shu sahifaning kirill yozuvidagi manzili (/katalog -> /uz-cyrl/katalog) */
export const cyrUrl = (path: string = location.pathname, rest: string = location.search + location.hash) => cyrHref(stripLang(path)) + rest;
/** Kirill yozuviga o'tish (o'zbek tili tanlangan deb eslab qolinadi — ruscha tanlov qaytarib yubormasin) */
export function goCyr(path: string) {
  try { localStorage.setItem('marmar_lang', 'uz'); } catch { /* */ }
  location.assign(cyrUrl(path));
}
const PUBLIC = (p: string) => !/^\/(admin|ilova|ustaxona)(\/|$)/.test(p);

/**
 * Birinchi ochilishda: ?lang=ru|uz yoki avval tanlangan rus tili — mos manzilga o'tkazadi.
 * Qidiruv robotlarida localStorage bo'lmaydi, ular har doim so'ralgan manzilni oladi.
 * true qaytsa — sahifa boshqa manzilga ketmoqda, ilovani chizish shart emas.
 */
export function langRedirect(): boolean {
  const p = location.pathname;
  if (!PUBLIC(p)) return false;
  // kirill varianti yo'q sahifa (/uz-cyrl/aloqa) — lotin yozuvidagi sahifasi ochiladi
  if (isCyrPath(p) && !isCyrRoute(stripCyr(p))) { location.replace(stripCyr(p) + location.search + location.hash); return true; }
  const q = new URLSearchParams(location.search);
  const ql = q.get('lang');
  let want: Lang | null = null;
  if (ql === 'ru' || ql === 'uz') {
    want = ql;
    q.delete('lang');
    try { localStorage.setItem('marmar_lang', ql); } catch { /* */ }
  } else {
    try { if (!isRuPath(p) && localStorage.getItem('marmar_lang') === 'ru') want = 'ru'; } catch { /* */ }
  }
  if (!want) return false;
  const s = q.toString();
  const url = langUrl(want, p, (s ? '?' + s : '') + location.hash);
  if (url === p + location.search + location.hash) return false;
  location.replace(url);
  return true;
}

/** Sahifa ochiq turganda: canonical va hreflang havolalari shu manzilga moslanadi.
 *  cyrOn — kirill yozuvi yoqilgan (sozlamalar): kirill varianti bor sahifalarda "uz-Cyrl" havolasi ham qo'yiladi */
export function setLangLinks(routerPath: string, lang: Lang, cyrOn = false) {
  const o = location.origin;
  const rel = routerPath || '/';
  const uz = o + rel, ru = o + '/ru' + (rel === '/' ? '/' : rel);
  const cy = cyrOn && isCyrRoute(rel) ? o + cyrHref(rel) : '';
  const put = (sel: string, attrs: Record<string, string>) => {
    let el = document.head.querySelector<HTMLLinkElement>(sel);
    if (!el) { el = document.createElement('link'); document.head.appendChild(el); }
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  };
  put('link[rel="canonical"]', { rel: 'canonical', href: CYR_MODE && cy ? cy : lang === 'ru' ? ru : uz });
  put('link[rel="alternate"][hreflang="uz"]', { rel: 'alternate', hreflang: 'uz', href: uz });
  const cyEl = document.head.querySelector('link[rel="alternate"][hreflang="uz-Cyrl"]');
  if (cy) put('link[rel="alternate"][hreflang="uz-Cyrl"]', { rel: 'alternate', hreflang: 'uz-Cyrl', href: cy });
  else cyEl?.remove();
  put('link[rel="alternate"][hreflang="ru"]', { rel: 'alternate', hreflang: 'ru', href: ru });
  put('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: uz });
}
