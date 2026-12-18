// Sahifa sarlavhasi, izohi va toifa manzillari — bitta joyda.
// Shu faylni ham prerender (Node, scripts/prerender.mjs), ham sayt (React, PublicLayout) ishlatadi:
// qidiruv tizimi oladigan statik HTML va brauzerdagi sarlavha bir xil chiqadi.
// Oddiy JavaScript: Node uni yig'ishsiz o'qiy oladi (turlari meta.d.ts da).

export const SITE = 'MARMAR';

/**
 * Bazadagi toifa slug'i -> saytdagi o'zbekcha manzil (/katalog/<...>).
 * Bazadagi slug'lar o'zgartirilmaydi: ombor (ustaxona) sinxroni ularga bog'langan.
 * Eski inglizcha manzillar (/katalog/granite) yangisiga yo'naltiriladi.
 */
export const CAT_ALIAS = {
  granite: 'granit',
  marble: 'marmar',
  custom: 'individual-dizayn',
  portrait: 'portret-gravirovka',
  services: 'qoshimcha-xizmatlar',
  'window-sills': 'padakolniklar',
};

/** toifaning saytdagi manzil qismi */
export const catSlug = (c) => (c && (CAT_ALIAS[c.slug] || c.slug)) || '';
/** manzildagi qismdan toifani topish: yangi (o'zbekcha) ham, eski (bazadagi) slug ham */
export const findCat = (cats, s) => (s ? cats.find((c) => catSlug(c) === s) || cats.find((c) => c.slug === s) : undefined);

const L = (o, f, lang) => String((o && (o[`${f}_${lang}`] || o[`${f}_uz`])) || '');
const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/** markdown'siz qisqa matn (izoh uchun) */
export function plain(s, max = 160) {
  const t = String(s || '').replace(/^#+\s+/gm, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
}

/** 2800000 -> "2 800 000 soʻm" */
export const fmtSom = (n, lang) => `${Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${lang === 'ru' ? 'сум' : 'soʻm'}`;

/** mahsulot turi: toifaga qarab (padakolnikni "qabr toshi" deb atamaslik uchun) */
function noun(cat, lang) {
  const s = cat && cat.slug;
  if (s === 'window-sills') return lang === 'ru' ? 'подоконник' : 'padakolnik';
  if (s === 'services') return '';
  return lang === 'ru' ? 'памятник' : 'qabr toshi';
}

export function productMeta(p, cat, lang, site = SITE) {
  const ru = lang === 'ru';
  const name = L(p, 'name', lang);
  const n = noun(cat, lang);
  const price = p.price ? fmtSom(p.price, lang) : (ru ? 'цена по запросу' : 'narxi kelishiladi');
  const sizeTxt = p.size ? (ru ? `, размер ${p.size}` : `, oʻlchami ${p.size}`) : '';
  const extra = oneLine(L(p, 'desc', lang)) || (ru ? 'Изготовление, гравировка и установка.' : 'Tayyorlash, gravirovka va oʻrnatish.');
  const title = ru ? `${name}${n ? ` — ${n}` : ''}, ${price} | ${site}` : `${name}${n ? ` ${n}` : ''} — ${price} | ${site}`;
  const lead = ru ? `${name}${n ? ` — ${n}` : ''}${sizeTxt}, ${p.price ? `цена ${price}` : price}.` : `${name}${n ? ` — ${n}` : ''}${sizeTxt}, ${p.price ? `narxi ${price}` : price}.`;
  return { title, desc: plain(`${lead} ${extra}`, 160) };
}

/** toifa sahifasi; admin "Kategoriyalar → SEO" da yozilgan sarlavha/izoh ustun (bo'sh bo'lsa — standart) */
export function categoryMeta(c, lang, site = SITE) {
  const ru = lang === 'ru';
  const name = L(c, 'name', lang);
  // faqat shu tildagi maydon (ruscha sahifaga o'zbekcha izoh tushmasin)
  const own = (f) => oneLine(c && c[`${f}_${lang}`]);
  return {
    title: own('seo_title') || `${name} — ${ru ? 'каталог' : 'katalog'} | ${site}`,
    desc: own('seo_desc') || plain(own('intro'), 160) || (ru ? `${name}: изделия из гранита и мрамора, фото и цены. ${site}, Джизак и Дустлик.` : `${name}: granit va marmar mahsulotlari, rasmlar va narxlar. ${site}, Jizzax va Doʻstlik.`),
  };
}

/** admin paneldagi "Sahifalar" (xizmatlar, savollar, maqolalar ...) */
export function sitePageMeta(sp, lang, site = SITE) {
  return { title: `${L(sp, 'title', lang)} — ${site}`, desc: L(sp, 'desc', lang) || plain(L(sp, 'body', lang)) };
}

/** src/seo/pages.json dagi doimiy sahifa; bosh sahifa uchun admin "SEO" sozlamasi ustun */
export function staticMeta(page, lang, seo) {
  const ru = lang === 'ru';
  const t = seo && (ru ? seo.title_ru : seo.title_uz);
  const d = seo && (ru ? seo.desc_ru : seo.desc_uz);
  return { title: t || L(page, 'title', lang), desc: d || L(page, 'desc', lang) };
}

// ---------- rasmlar: CI yasagan kichik WebP nusxalar (scripts/prerender.mjs) ----------
/** <img sizes>: ekranda rasm qancha joy egallashi (prerender'dagi preload bilan bir xil bo'lishi shart) */
export const IMG_SIZES = {
  card: '(min-width: 1024px) 300px, (min-width: 640px) 45vw, 48vw',
  main: '(min-width: 768px) 600px, 92vw',
};
/** site-media ichidagi asl fayl -> nusxa: product/2026/x.png -> v/product/2026/x-400.webp */
export const variantPath = (key, w) => `v/${key.replace(/\.[a-z0-9]+$/i, '')}-${w}.webp`;
/** asl rasm manzili -> { srcset, w, h } yoki null (nusxa hali yasalmagan bo'lsa) */
export function imgVariants(url, map) {
  if (!map || !map.b || !map.m || typeof url !== 'string' || !url.startsWith(map.b)) return null;
  const key = url.slice(map.b.length);
  const e = map.m[key];
  if (!Array.isArray(e) || !Array.isArray(e[2]) || !e[2].length) return null;
  return { srcset: e[2].map((w) => `${map.b}${variantPath(key, w)} ${w}w`).join(', '), w: e[0], h: e[1] };
}
