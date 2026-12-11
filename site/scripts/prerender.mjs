// Yig'ishdan keyin: har bir sahifa uchun alohida HTML (qidiruv tizimlari uchun).
//
// GitHub Pages ichki manzillarga (masalan /katalog) 404 qaytaradi va sayt 404.html orqali ochiladi —
// Google va Yandex bunday sahifalarni indekslamaydi. Shu sababli dist/ ga katalog.html, padakolnik.html …
// yoziladi: ular 200 bilan ochiladi, har birida o'z sarlavhasi, izohi, canonical, hreflang va
// JavaScriptsiz ham o'qiladigan to'liq matn bor (React yuklanganda bu matn odatdagi sahifa bilan almashadi).
//
// Tillar: o'zbekcha — /katalog, ruscha — /ru/katalog (har biri alohida sahifa, hreflang bilan bog'langan).
// Mahsulotlar: /mahsulot/<slug>; eski /mahsulot/<uuid> manzillari yangisiga yo'naltiriladi.
// Shuningdek: filiallar uchun LocalBusiness (Schema.org), sitemap.xml (hreflang bilan) va robots.txt.
//
// Sinov uchun: PRERENDER_FIXTURE=fayl.json — ma'lumot bazadan emas, shu fayldan olinadi.
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://toshtarosh.uz';
const DIST = path.resolve('dist');
const SB_URL = 'https://mjhthzxdctpdpsgpkawe.supabase.co';
// ommaviy (anon) kalit — saytning o'zida ham shu turadi
const SB_KEY = (fs.readFileSync('src/lib/supabase.ts', 'utf8').match(/DEFAULT_ANON = '([^']+)'/) || [])[1];
const FIXTURE = process.env.PRERENDER_FIXTURE ? JSON.parse(fs.readFileSync(process.env.PRERENDER_FIXTURE, 'utf8')) : null;
const LANGS = ['uz', 'ru'];

const pages = JSON.parse(fs.readFileSync('src/seo/pages.json', 'utf8'));
const tpl = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const som = (n, lang = 'uz') => `${Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/\s/g, ' ')} ${lang === 'ru' ? 'сум' : 'soʻm'}`;
const ldScript = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

async function sb(key, q) {
  if (FIXTURE) return FIXTURE[key] ?? [];
  if (!SB_KEY) return [];
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${q}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, signal: AbortSignal.timeout(15000) });
    return r.ok ? await r.json() : [];
  } catch (e) {
    console.warn('prerender: maʼlumot olinmadi:', q.split('?')[0], e.message);
    return [];
  }
}

function mdInline(s, lang) {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:\/|https?:|tel:|mailto:)[^)\s]*)\)/g, (_, t, u) => `<a href="${u.startsWith('/') ? href(lang, u.slice(1)) : u}">${t}</a>`);
}
function mdHtml(text, lang) {
  const out = []; let cur = null;
  for (const raw of String(text || '').replace(/\r/g, '').split('\n')) {
    const l = raw.trim();
    if (!l) { cur = null; continue; }
    if (l.startsWith('### ')) { out.push({ t: 'h3', lines: [l.slice(4)] }); cur = null; continue; }
    if (l.startsWith('## ')) { out.push({ t: 'h2', lines: [l.slice(3)] }); cur = null; continue; }
    const ul = /^[-•]\s+/.test(l); const ol = /^\d+[.)]\s+/.test(l);
    const t = ul ? 'ul' : ol ? 'ol' : 'p';
    const txt = ul ? l.replace(/^[-•]\s+/, '') : ol ? l.replace(/^\d+[.)]\s+/, '') : l;
    if (cur && cur.t === t) cur.lines.push(txt); else { cur = { t, lines: [txt] }; out.push(cur); }
  }
  return out.map((b) => b.t === 'p' ? `<p>${b.lines.map((x) => mdInline(x, lang)).join('<br>')}</p>`
    : b.t === 'ul' || b.t === 'ol' ? `<${b.t}>${b.lines.map((x) => `<li>${mdInline(x, lang)}</li>`).join('')}</${b.t}>`
    : `<${b.t}>${mdInline(b.lines[0], lang)}</${b.t}>`).join('');
}
const plain = (s, max = 160) => {
  const t = String(s || '').replace(/^#+\s+/gm, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
};
const faqItems = (text) => String(text || '').replace(/\r/g, '').split(/^##\s+/m).map((s) => s.trim()).filter(Boolean)
  .map((s) => { const nl = s.indexOf('\n'); return nl < 0 ? { q: s, a: '' } : { q: s.slice(0, nl).trim(), a: s.slice(nl + 1).trim() }; });

/** o'zbekcha: /katalog, ruscha: /ru/katalog; bosh sahifa: / va /ru/ */
const href = (lang, route) => (lang === 'ru' ? '/ru/' : '/') + (route || '');
const abs = (lang, route) => ORIGIN + href(lang, route);
/** maydonning shu tildagi qiymati, bo'lmasa o'zbekchasi */
const L = (o, f, lang) => String((o && (o[`${f}_${lang}`] || o[`${f}_uz`])) || '');
const T = (uz, ru) => ({ uz, ru });
const W = {
  home: T('Bosh sahifa', 'Главная'), catalog: T('Katalog', 'Каталог'), price: T('Narxi', 'Цена'), size: T('Oʻlchami', 'Размер'),
  material: T('Material', 'Материал'), onRequest: T('Narxi kelishiladi', 'Цена по запросу'), order: T('Buyurtma berish', 'Оформить заказ'),
  call: T('Qoʻngʻiroq qilish', 'Позвонить'), branches: T('Filiallarimiz', 'Наши филиалы'), address: T('Manzil', 'Адрес'),
  phone: T('Telefon', 'Телефон'), hours: T('Ish vaqti', 'Время работы'), map: T('Xaritada ochish', 'Открыть на карте'),
  products: T('Mahsulotlar', 'Изделия'), cats: T('Boʻlimlar', 'Разделы'), more: T('Shu boʻlimdagi boshqa mahsulotlar', 'Другие изделия этого раздела'),
  empty: T('Hozircha bu boʻlimda mahsulot yoʻq — narx va modellarni telefon orqali soʻrang.', 'Пока в этом разделе нет изделий — уточните модели и цены по телефону.'),
  articles: T('Foydali maqolalar', 'Полезные статьи'), news: T('Yangiliklar', 'Новости'), lang: T('Tilni tanlang', 'Выберите язык'),
  tg: T('Telegram', 'Telegram'),
};
const w = (k, lang) => W[k][lang];

const NAV = [
  ['', W.home], ['katalog', W.catalog], ['kalkulyator', T('Narx kalkulyatori', 'Калькулятор цены')], ['konstruktor', T('Konstruktor', 'Конструктор')],
  ['padakolnik', T('Padakolnik', 'Подоконники')], ['xizmatlar', T('Xizmatlar', 'Услуги')], ['uzoqdan-buyurtma', T('Uzoqdan buyurtma', 'Заказ издалека')],
  ['shartlar', T('Narx va shartlar', 'Цены и условия')], ['savollar', T('Savollar', 'Вопросы')], ['maqolalar', W.articles],
  ['sharhlar', T('Sharhlar', 'Отзывы')], ['buyurtma', W.order],
];

// ---------- ma'lumotlar ----------
const [settingsRow] = await sb('settings', 'site_settings?select=value&key=eq.main');
const S = settingsRow?.value || {};
const seo = S.seo || {};
const cats = await sb('cats', 'site_categories?select=id,slug,name_uz,name_ru&visible=eq.true&order=sort');
const spages = await sb('spages', 'site_pages?select=slug,kind,title_uz,title_ru,desc_uz,desc_ru,body_uz,body_ru,image&visible=eq.true&order=sort');
const articles = spages.filter((p) => p.kind === 'article');
const prods = (await sb('prods', 'site_products?select=id,slug,category_id,name_uz,name_ru,desc_uz,desc_ru,price,images,size,material,updated_at&visible=eq.true&order=sort'))
  .filter((p) => /^[a-z0-9][a-z0-9-]{0,99}$/.test(p.slug || ''));
const sections = (await sb('sections', 'site_sections?select=key,type,content,sort&enabled=eq.true&order=sort')).filter((s) => (s.sort ?? 0) < 100);
const news = await sb('news', 'site_news?select=id,title_uz,title_ru,body_uz,body_ru,created_at&published=eq.true&order=created_at.desc&limit=20');
const sec = (type) => sections.find((s) => s.type === type)?.content || {};
const firstImg = (p) => (Array.isArray(p?.images) ? p.images.find((x) => typeof x === 'string' && /^https:\/\//.test(x)) : '') || '';
const imgs = (p) => (Array.isArray(p?.images) ? p.images.filter((x) => typeof x === 'string' && /^https:\/\//.test(x)) : []);
const ogDefault = firstImg(prods[0]);
const catOf = (p) => cats.find((c) => c.id === p.category_id);
const site = S.site_name || 'MARMAR';

// ---------- filiallar: ko'rinadigan matn va LocalBusiness ----------
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const e164 = (s) => { const d = String(s || '').replace(/\D/g, ''); return d.length >= 9 ? '+' + (d.length === 9 ? '998' + d : d) : ''; };
const hm = (h, m) => `${String(h).padStart(2, '0')}:${m}`;
/** "9:00 – 17:00" -> 09:00/17:00; bo'sh bo'lsa ustaxona ish vaqti 9:00–17:00 */
function hoursOf(text) {
  const m = String(text || '').match(/(\d{1,2})[:.](\d{2})\s*[–—-]\s*(\d{1,2})[:.](\d{2})/);
  return m ? { opens: hm(m[1], m[2]), closes: hm(m[3], m[4]) } : { opens: '09:00', closes: '17:00' };
}
const DEFAULT_BRANCHES = [
  { id: 'dostlik', name_uz: 'Doʻstlik filiali', name_ru: 'Филиал Дустлик', phone: '+998 20 015 50 50', lat: 40.525083, lng: 68.040861, map_link: 'https://maps.app.goo.gl/7qXw45EHKvaqzR3PA',
    address_uz: 'Jizzax viloyati, Doʻstlik tumani, avtoshoxbekat hududida', address_ru: 'Джизакская обл., Дустликский район, у автовокзала' },
  { id: 'jizzax', name_uz: 'Jizzax shahar filiali', name_ru: 'Филиал г. Джизак', phone: '+998 88 074 67 67', lat: 40.142056, lng: 67.828806, map_link: 'https://maps.app.goo.gl/fVL6oXebRfmE1V2Z7',
    address_uz: 'Jizzax shahri, Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida', address_ru: 'г. Джизак, проспект Ислама Каримова, рядом с кладбищем Ходжа мазар' },
];
const BR = (Array.isArray(S.branches) && S.branches.length ? S.branches : DEFAULT_BRANCHES).filter((b) => b && b.id);
const brHours = (b, lang) => L(b, 'hours', lang) || L(S, 'hours', lang) || '9:00 – 17:00';
/** manzil matnidan: viloyat, tuman/shahar va ko'cha */
function postal(addr, lang) {
  const parts = String(addr || '').split(/,\s*/).map((x) => x.trim()).filter(Boolean);
  const region = parts.find((x) => /viloyat|обл/i.test(x));
  const locality = parts.find((x) => x !== region && /tuman|shahr|район|^г\.|город/i.test(x));
  const street = parts.filter((x) => x !== region && x !== locality).join(', ');
  return {
    '@type': 'PostalAddress',
    streetAddress: street || addr,
    ...(locality ? { addressLocality: locality.replace(/^г\.\s*/, '') } : {}),
    addressRegion: region || (lang === 'ru' ? 'Джизакская область' : 'Jizzax viloyati'),
    addressCountry: 'UZ',
  };
}
function bizGraph(lang) {
  const logo = S.logo && /^https:\/\//.test(S.logo) ? S.logo : ORIGIN + '/favicon.png';
  const tg = String(S.telegram || '').replace(/^@/, '');
  const org = {
    '@type': 'Organization', '@id': ORIGIN + '/#org', name: site, url: ORIGIN + '/', logo,
    description: lang === 'ru' ? 'Памятники из гранита и мрамора, гравировка, установка, подоконники.' : 'Granit va marmar yodgorlik toshlari, gravirovka, oʻrnatish, padakolniklar.',
    ...(e164((S.phones || [])[0]) ? { telephone: e164(S.phones[0]) } : {}),
    ...(tg ? { sameAs: [`https://t.me/${tg}`] } : {}),
  };
  const biz = BR.map((b) => {
    const h = hoursOf(brHours(b, lang));
    const tel = e164(b.phone) || e164((S.phones || [])[0]);
    return {
      '@type': 'LocalBusiness', '@id': `${ORIGIN}/#${b.id}`,
      name: `${site} — ${L(b, 'name', lang)}`,
      url: abs(lang, ''), image: ogDefault || logo, logo,
      ...(tel ? { telephone: tel } : {}),
      parentOrganization: { '@id': ORIGIN + '/#org' },
      address: postal(L(b, 'address', lang), lang),
      ...(Number.isFinite(+b.lat) && Number.isFinite(+b.lng) && b.lat !== null ? { geo: { '@type': 'GeoCoordinates', latitude: +b.lat, longitude: +b.lng } } : {}),
      ...(b.map_link ? { hasMap: b.map_link } : {}),
      openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: h.opens, closes: h.closes }],
    };
  });
  return { '@context': 'https://schema.org', '@graph': [org, ...biz] };
}
function branchesHtml(lang) {
  return `<section><h2>${w('branches', lang)}</h2>${BR.map((b) => {
    const tel = b.phone || (S.phones || [])[0];
    return `<div itemscope><h3>${esc(L(b, 'name', lang))}</h3><p>${w('address', lang)}: ${esc(L(b, 'address', lang))}</p>`
      + (tel ? `<p>${w('phone', lang)}: <a href="tel:${e164(tel)}">${esc(tel)}</a></p>` : '')
      + `<p>${w('hours', lang)}: ${esc(brHours(b, lang))}</p>`
      + (b.map_link ? `<p><a href="${esc(b.map_link)}" rel="noopener">${w('map', lang)}</a></p>` : '') + '</div>';
  }).join('')}${S.telegram ? `<p>${w('tg', lang)}: <a href="https://t.me/${esc(String(S.telegram).replace(/^@/, ''))}">${esc(S.telegram)}</a></p>` : ''}</section>`;
}

// ---------- umumiy qismlar ----------
const prodLi = (p, lang) => `<li><a href="${href(lang, 'mahsulot/' + p.slug)}">${esc(L(p, 'name', lang))}</a>${p.size ? ` — ${w('size', lang).toLowerCase()} ${esc(p.size)}` : ''} — ${p.price ? som(p.price, lang) : w('onRequest', lang)}</li>`;
const prodList = (list, lang) => list.length ? `<ul>${list.map((p) => prodLi(p, lang)).join('')}</ul>` : `<p>${w('empty', lang)}</p>`;
const catList = (lang) => `<ul>${cats.filter((c) => /^[a-z0-9-]+$/.test(c.slug || '')).map((c) => `<li><a href="${href(lang, 'katalog/' + c.slug)}">${esc(L(c, 'name', lang))}</a></li>`).join('')}</ul>`;
const crumbs = (lang, items) => `<nav aria-label="breadcrumb"><p>${items.map(([r, n], i) => i === items.length - 1 ? esc(n) : `<a href="${href(lang, r)}">${esc(n)}</a>`).join(' › ')}</p></nav>`;
const crumbsLd = (lang, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([r, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(lang, r) })) });
const pageText = (p, lang) => `<h1>${esc(L(p, 'h1', lang))}</h1>${L(p, 'text', lang) ? `<p>${esc(L(p, 'text', lang))}</p>` : ''}`;

const written = new Set();
const sitemap = new Map(); // route -> { priority, lastmod }

function fileFor(lang, route) {
  const base = lang === 'ru' ? (route ? `ru/${route}` : 'ru') : route;
  if (!base) return [path.join(DIST, 'index.html')];
  const files = [path.join(DIST, `${base}.html`)];
  // /katalog ham, /katalog/ ham 200 bilan ochilsin (ichma-ich bo'lmagan manzillar uchun)
  if (!route.includes('/')) files.push(path.join(DIST, base, 'index.html'));
  return files;
}

function write(route, lang, { title, desc, body, image, priority = '0.6', extraHead = '', lastmod = '' }) {
  const url = abs(lang, route);
  let h = tpl;
  h = h.replace(/<html lang="[a-z]+"/, `<html lang="${lang}"`);
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
  if (seo.keywords) h = h.replace(/<meta name="keywords"[^>]*>\s*/, '').replace('</title>', `</title>\n    <meta name="keywords" content="${esc(seo.keywords)}" />`);
  // kompaniya va filiallar (Schema.org) — admin paneldagi filiallar ma'lumotidan
  const LD_RE = /<!-- Google va Yandex uchun[^>]*-->\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/;
  h = LD_RE.test(h) ? h.replace(LD_RE, ldScript(bizGraph(lang))) : h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ldScript(bizGraph(lang)));
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="uz" href="${abs('uz', route)}" />`,
    `<link rel="alternate" hreflang="ru" href="${abs('ru', route)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${abs('uz', route)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${esc(site)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${esc(image || ORIGIN + '/favicon.png')}" />`,
    `<meta property="og:locale" content="${lang === 'ru' ? 'ru_RU' : 'uz_UZ'}" />`,
    `<meta property="og:locale:alternate" content="${lang === 'ru' ? 'uz_UZ' : 'ru_RU'}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
  h = h.replace('</head>', `    ${head}${extraHead ? '\n    ' + extraHead : ''}\n  </head>`);
  // JavaScriptsiz ham o'qiladigan matn (React yuklanganda createRoot uni almashtiradi)
  const other = lang === 'ru' ? 'uz' : 'ru';
  const header = `<header><p><a href="${href(lang, '')}"><strong>${esc(site)}</strong></a> · <a href="${href(other, route)}" hreflang="${other}" lang="${other}">${other === 'ru' ? 'Русский' : 'Oʻzbekcha'}</a></p></header>`;
  const nav = `<nav><ul>${NAV.map(([r, n]) => `<li><a href="${href(lang, r)}">${esc(n[lang])}</a></li>`).join('')}</ul></nav>`;
  h = h.replace('<div id="root"></div>', `<div id="root"><div style="max-width:860px;margin:32px auto;padding:0 20px;font-family:Manrope,system-ui,sans-serif;color:#22303a;line-height:1.6">${header}<main>${body}</main>${nav}<footer>${branchesHtml(lang)}</footer></div></div>`);
  for (const f of fileFor(lang, route)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, h);
  }
  const top = lang === 'ru' ? 'ru' : route.split('/')[0];
  if (top) { written.add(top); if (lang === 'ru' || !route.includes('/')) written.add(`${top}.html`); }
  const sm = sitemap.get(route) || { priority, lastmod };
  sitemap.set(route, sm);
}

/** eski manzil -> yangi manzil (GitHub Pages 301 bera olmaydi: canonical + darhol yo'naltirish) */
function redirect(fromRoute, toUrlPath, label) {
  const to = ORIGIN + toUrlPath;
  const h = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>${esc(label)} — ${esc(site)}</title>`
    + `<link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=${toUrlPath}">`
    + `<script>location.replace(${JSON.stringify(toUrlPath)}+location.search+location.hash)</script></head>`
    + `<body><p><a href="${toUrlPath}">${esc(label)}</a></p></body></html>`;
  const f = path.join(DIST, `${fromRoute}.html`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, h);
  written.add(fromRoute.split('/')[0]);
}

// ---------- sahifalar (har biri ikki tilda) ----------
for (const lang of LANGS) {
  const ru = lang === 'ru';
  // Bosh sahifa
  const home = pages[''];
  const hero = sec('hero')[lang] || {}, prodSec = sec('products')[lang] || {}, proc = sec('process')[lang] || {}, about = sec('about')[lang] || {};
  write('', lang, {
    title: (ru ? seo.title_ru : seo.title_uz) || L(home, 'title', lang), desc: (ru ? seo.desc_ru : seo.desc_uz) || L(home, 'desc', lang),
    image: ogDefault, priority: '1.0',
    body: pageText(home, lang)
      + (hero.title ? `<h2>${esc(hero.title)}</h2>${hero.subtitle ? `<p>${esc(hero.subtitle)}</p>` : ''}` : '')
      + `<section><h2>${esc(prodSec.title || w('catalog', lang))}</h2>${prodSec.subtitle ? `<p>${esc(prodSec.subtitle)}</p>` : ''}<h3>${w('cats', lang)}</h3>${catList(lang)}<h3>${w('products', lang)}</h3>${prodList(prods, lang)}</section>`
      + (Array.isArray(proc.steps) && proc.steps.length ? `<section><h2>${esc(proc.title || '')}</h2><ol>${proc.steps.map((s) => `<li><strong>${esc(s.t)}</strong> — ${esc(s.d)}</li>`).join('')}</ol></section>` : '')
      + (about.body ? `<section><h2>${esc(about.title || '')}</h2><p>${esc(about.body)}</p></section>` : '')
      + (articles.length ? `<section><h2>${w('articles', lang)}</h2><ul>${articles.filter((a) => /^[a-z0-9-]{2,60}$/.test(a.slug || '')).map((a) => `<li><a href="${href(lang, 'maqolalar/' + a.slug)}">${esc(L(a, 'title', lang))}</a></li>`).join('')}</ul></section>` : ''),
  });

  for (const [route, p] of Object.entries(pages)) {
    if (!route) continue;
    let body = pageText(p, lang);
    if (route === 'maqolalar') body += `<ul>${articles.filter((a) => /^[a-z0-9-]{2,60}$/.test(a.slug || '')).map((a) => `<li><a href="${href(lang, 'maqolalar/' + a.slug)}">${esc(L(a, 'title', lang))}</a> — ${esc(L(a, 'desc', lang) || plain(L(a, 'body', lang), 120))}</li>`).join('')}</ul>`;
    if (route === 'katalog') body += `<h2>${w('cats', lang)}</h2>${catList(lang)}<h2>${w('products', lang)}</h2>${prodList(prods, lang)}`;
    if (route === 'yangiliklar' && news.length) body += `<ul>${news.map((n) => `<li><strong>${esc(L(n, 'title', lang))}</strong>${L(n, 'body', lang) ? ` — ${esc(plain(L(n, 'body', lang), 200))}` : ''}</li>`).join('')}</ul>`;
    const noIndexish = ['kuzatish', 'buyurtma', 'maxfiylik'].includes(route);
    write(route, lang, { title: L(p, 'title', lang), desc: L(p, 'desc', lang), body, image: ogDefault, priority: route === 'katalog' ? '0.9' : noIndexish ? '0.3' : '0.7' });
  }

  for (const c of cats) {
    if (!/^[a-z0-9-]+$/.test(c.slug || '')) continue;
    const name = L(c, 'name', lang);
    const list = prods.filter((p) => p.category_id === c.id);
    const items = [['', w('home', lang)], ['katalog', w('catalog', lang)], [`katalog/${c.slug}`, name]];
    write(`katalog/${c.slug}`, lang, {
      title: `${name} — ${ru ? 'каталог' : 'katalog'} | ${site}`,
      desc: ru ? `${name}: памятники из гранита и мрамора, фото и цены. ${site}, Джизак и Дустлик.` : `${name}: granit va marmar mahsulotlari, rasmlar va narxlar. ${site}, Jizzax va Doʻstlik.`,
      image: firstImg(list[0]) || ogDefault, priority: '0.8', extraHead: ldScript(crumbsLd(lang, items)),
      body: crumbs(lang, items) + `<h1>${esc(name)}</h1>${prodList(list, lang)}<p><a href="${href(lang, 'katalog')}">${w('catalog', lang)}</a></p>`,
    });
  }

  for (const p of prods) {
    const name = L(p, 'name', lang), desc0 = L(p, 'desc', lang), cat = catOf(p);
    const price = p.price ? som(p.price, lang) : w('onRequest', lang);
    const extra = String(desc0 || '').replace(/\s+/g, ' ').trim() || (ru ? 'Изготовление, гравировка и установка.' : 'Tayyorlash, gravirovka va oʻrnatish.');
    const sizeTxt = p.size ? (ru ? `, размер ${p.size}` : `, oʻlchami ${p.size}`) : '';
    const items = [['', w('home', lang)], ['katalog', w('catalog', lang)], ...(cat && /^[a-z0-9-]+$/.test(cat.slug || '') ? [[`katalog/${cat.slug}`, L(cat, 'name', lang)]] : []), [`mahsulot/${p.slug}`, name]];
    const pics = imgs(p);
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name, url: abs(lang, `mahsulot/${p.slug}`), sku: p.slug,
      ...(pics.length ? { image: pics } : {}), description: plain(`${name}${sizeTxt}. ${extra}`, 500), brand: { '@type': 'Brand', name: site },
      ...(p.material ? { material: p.material } : {}),
      ...(p.size ? { additionalProperty: [{ '@type': 'PropertyValue', name: ru ? 'Размер' : 'Oʻlchami', value: p.size }] } : {}),
      ...(p.price ? { offers: { '@type': 'Offer', price: Number(p.price), priceCurrency: 'UZS', availability: 'https://schema.org/InStock', url: abs(lang, `mahsulot/${p.slug}`), seller: { '@id': ORIGIN + '/#org' } } } : {}),
    };
    const related = prods.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 6);
    const tel = (BR[0] && BR[0].phone) || (S.phones || [])[0];
    write(`mahsulot/${p.slug}`, lang, {
      title: ru ? `${name} — памятник, ${price} | ${site}` : `${name} qabr toshi — ${price} | ${site}`,
      desc: (ru ? `${name} — памятник${sizeTxt}, цена ${price}. ${extra}` : `${name} — qabr toshi${sizeTxt}, narxi ${price}. ${extra}`).slice(0, 160),
      image: firstImg(p) || ogDefault, priority: '0.8', lastmod: String(p.updated_at || '').slice(0, 10),
      extraHead: ldScript(ld) + '\n    ' + ldScript(crumbsLd(lang, items)),
      body: crumbs(lang, items) + `<h1>${esc(name)}</h1>`
        + pics.map((u, i) => `<img src="${esc(u)}" alt="${esc(name)}${i ? ` — ${i + 1}` : ''}" loading="${i ? 'lazy' : 'eager'}" style="max-width:100%;height:auto;display:block;margin:12px 0">`).join('')
        + `<p><strong>${w('price', lang)}:</strong> ${esc(price)}</p>`
        + (p.size || p.material ? `<dl>${p.size ? `<dt>${w('size', lang)}</dt><dd>${esc(p.size)}</dd>` : ''}${p.material ? `<dt>${w('material', lang)}</dt><dd>${esc(p.material)}</dd>` : ''}</dl>` : '')
        + (desc0 ? `<div>${mdHtml(desc0, lang)}</div>` : '')
        + `<p><a href="${href(lang, 'buyurtma')}">${w('order', lang)}</a>${tel ? ` · <a href="tel:${e164(tel)}">${w('call', lang)}: ${esc(tel)}</a>` : ''}</p>`
        + (related.length ? `<h2>${w('more', lang)}</h2>${prodList(related, lang)}` : ''),
    });
  }

  // Admin paneldagi "Sahifalar": Xizmatlar, Uzoqdan buyurtma, ... va maqolalar
  for (const sp of spages) {
    if (!/^[a-z0-9-]{2,60}$/.test(sp.slug || '')) continue;
    const route = sp.kind === 'article' ? `maqolalar/${sp.slug}` : sp.slug;
    if (sp.kind !== 'article' && Object.prototype.hasOwnProperty.call(pages, sp.slug)) continue;
    const bodyMd = L(sp, 'body', lang);
    let extraHead = '';
    if (sp.kind === 'faq') {
      const items = faqItems(bodyMd).filter((x) => x.q && x.a);
      if (items.length) extraHead = ldScript({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: plain(x.a, 1000) } })) });
    }
    write(route, lang, {
      title: `${L(sp, 'title', lang)} — ${site}`, desc: L(sp, 'desc', lang) || plain(bodyMd), image: sp.image || ogDefault, extraHead,
      priority: sp.kind === 'article' ? '0.6' : '0.8',
      body: `<h1>${esc(L(sp, 'title', lang))}</h1>${mdHtml(bodyMd, lang)}`,
    });
  }
}

// eski /mahsulot/<uuid> havolalari -> /mahsulot/<slug>
for (const p of prods) if (/^[0-9a-f-]{36}$/i.test(p.id || '')) redirect(`mahsulot/${p.id}`, `/mahsulot/${p.slug}`, p.name_uz);

// sitemap.xml (har bir sahifa ikki tilda, hreflang bilan) va robots.txt
const alt = (route) => LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(l, route)}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${abs('uz', route)}"/>`;
const urls = [];
for (const [route, s] of sitemap) for (const l of LANGS) urls.push(`  <url><loc>${abs(l, route)}</loc>${alt(route)}${s.lastmod ? `<lastmod>${s.lastmod}</lastmod>` : ''}<priority>${s.priority}</priority></url>`);
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /admin
Disallow: /ustaxona/
Disallow: /ilova/
Disallow: /kabinet
Disallow: /ru/kabinet

Sitemap: ${ORIGIN}/sitemap.xml
`);
written.add('sitemap.xml');
written.add('robots.txt');
// ish jarayoni (workflow) qaysi fayllarni ildizga qo'shishini bilishi uchun
fs.writeFileSync(path.join(DIST, '.seo-files'), [...written].sort().join('\n') + '\n');
console.log(`prerender: ${sitemap.size} sahifa × ${LANGS.length} til, ${cats.length} toifa, ${prods.length} mahsulot, ${BR.length} filial`);
