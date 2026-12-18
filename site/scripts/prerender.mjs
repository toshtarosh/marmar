// Yig'ishdan keyin: har bir sahifa uchun alohida HTML (qidiruv tizimlari uchun).
//
// GitHub Pages ichki manzillarga (masalan /katalog) 404 qaytaradi va sayt 404.html orqali ochiladi —
// Google va Yandex bunday sahifalarni indekslamaydi. Shu sababli dist/ ga katalog.html, padakolnik.html …
// yoziladi: ular 200 bilan ochiladi, har birida o'z sarlavhasi, izohi, canonical, hreflang va
// JavaScriptsiz ham o'qiladigan to'liq matn bor (React yuklanganda bu matn odatdagi sahifa bilan almashadi).
//
// Tillar: o'zbekcha — /katalog, ruscha — /ru/katalog (har biri alohida sahifa, hreflang bilan bog'langan).
// Mahsulotlar: /mahsulot/<slug>; eski /mahsulot/<uuid> manzillari yangisiga yo'naltiriladi.
// Toifalar: /katalog/granit (o'zbekcha manzil, src/seo/meta.js), eski /katalog/granite — yo'naltiriladi.
// Mahsulotsiz toifalar sahifa sifatida chiqmaydi (yupqa sahifa bo'lmasin), ularning eski manzili /katalog ga.
// Shuningdek: filiallar uchun LocalBusiness (Schema.org), sitemap.xml (hreflang bilan) va robots.txt.
//
// Ma'lumot olinmasa yig'ish XATO bilan to'xtaydi (sayt bo'sh katalog bilan joylanib ketmasin).
// Sinov uchun: PRERENDER_FIXTURE=fayl.json — ma'lumot bazadan emas, shu fayldan olinadi.
//
// Rasmlar: SUPABASE_SERVICE_KEY berilgan bo'lsa (faqat GitHub Actions'da), mahsulot rasmlarining kichik WebP
// nusxalari (400/720/1080 px) yasalib, site-media/v/ ga yuklanadi; ro'yxati img-map.json va sahifadagi
// window.__IMG da. Avvalgi yig'ishda yasalganlari qayta yuklanmaydi (Supabase trafigi tejaladi).
// Kalit bo'lmasa — yangi nusxa yasalmaydi, sayt asl rasmlarni ko'rsataveradi.
import fs from 'node:fs';
import path from 'node:path';
import { CAT_ALIAS, catSlug, categoryMeta, plain, productMeta, sitePageMeta, staticMeta, fmtSom, imgVariants, IMG_SIZES, variantPath } from '../src/seo/meta.js';
import { cyr, cyrHref, isCyrRoute } from '../src/seo/cyr.js';

const ORIGIN = 'https://toshtarosh.uz';
const DIST = path.resolve('dist');
const SB_URL = 'https://mjhthzxdctpdpsgpkawe.supabase.co';
// ommaviy (anon) kalit — saytning o'zida ham shu turadi
const SB_KEY = (fs.readFileSync('src/lib/supabase.ts', 'utf8').match(/DEFAULT_ANON = '([^']+)'/) || [])[1];
const FIXTURE = process.env.PRERENDER_FIXTURE ? JSON.parse(fs.readFileSync(process.env.PRERENDER_FIXTURE, 'utf8')) : null;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';
// faqat mahalliy sinov uchun: nusxalar Supabase'ga emas, shu papkaga yoziladi
const IMG_DIR = process.env.PRERENDER_IMG_DIR || '';
const LANGS = ['uz', 'ru'];

const pages = JSON.parse(fs.readFileSync('src/seo/pages.json', 'utf8'));
let tpl = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
// shablon — vite build chiqargan toza index.html bo'lishi shart (prerender ikki marta ketma-ket ishlasa, bosh sahifa shablon bo'lib qoladi)
if (!tpl.includes('<div id="root"></div>') || tpl.includes('data-pre=')) {
  throw new Error('prerender: dist/index.html allaqachon qayta ishlangan — avval "vite build" ni ishga tushiring');
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const som = (n, lang = 'uz') => fmtSom(n, lang);
const ldScript = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Supabase REST: 3 marta urinadi, baribir bo'lmasa — xato (yig'ish to'xtaydi) */
async function sb(key, q, body) {
  if (FIXTURE) return FIXTURE[key] ?? [];
  if (!SB_KEY) throw new Error('prerender: anon kalit topilmadi (src/lib/supabase.ts)');
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/${q}`, {
        method: body ? 'POST' : 'GET',
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });
      if (r.ok) return await r.json();
      last = new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    } catch (e) { last = e; }
    await sleep(1500 * (i + 1));
  }
  throw new Error(`prerender: maʼlumot olinmadi (${q.split('?')[0]}): ${last?.message || last}`);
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
  tg: T('Telegram', 'Telegram'), published: T('Eʼlon qilingan', 'Опубликовано'), updated: T('Yangilangan', 'Обновлено'),
};
const w = (k, lang) => W[k][lang];

// statik menyu (React'dagi yuqori menyu tartibida, keyin qolgan sahifalar); portfolio — faqat ish bo'lsa (pastda qo'shiladi)
const NAV = [
  ['', W.home], ['katalog', W.catalog], ['xizmatlar', T('Xizmatlar', 'Услуги')], ['portfolio', T('Portfolio', 'Портфолио')],
  ['shartlar', T('Narx va toʻlov', 'Цены и оплата')], ['maqolalar', W.articles], ['aloqa', T('Aloqa', 'Контакты')],
  ['kalkulyator', T('Narx kalkulyatori', 'Калькулятор цены')], ['konstruktor', T('Konstruktor', 'Конструктор')],
  ['padakolnik', T('Padakolnik', 'Подоконники')], ['uzoqdan-buyurtma', T('Uzoqdan buyurtma', 'Заказ издалека')],
  ['savollar', T('Savollar', 'Вопросы')], ['sharhlar', T('Sharhlar', 'Отзывы')], ['biz-haqimizda', T('Biz haqimizda', 'О нас')], ['buyurtma', W.order],
];
// hududiy sahifalar (src/public/InfoPages.tsx REGION_SLUGS bilan bir xil)
const REGION_SLUGS = ['jizzax', 'jizzax-viloyati', 'dostlik'];

// ---------- ma'lumotlar ----------
const [settingsRow] = await sb('settings', 'site_settings?select=value&key=eq.main');
if (!settingsRow?.value) throw new Error('prerender: site_settings (main) topilmadi — yigʻish toʻxtatildi');
const S = settingsRow.value;
const seo = S.seo || {};
// o'zbekcha kirill yozuvi (/uz-cyrl/...): admin Sozlamalarda o'chirilmagan va o'zbek tili yoqilgan bo'lsa
const CYR_ON = S.cyrillic !== false && (!Array.isArray(S.languages) || !S.languages.length || S.languages.includes('uz'));
/** kirill varianti yozilgan sahifalar (sitemap va hreflang uchun) */
const cyrWritten = new Set();
const catsAll = (await sb('cats', 'site_categories?select=*&visible=eq.true&order=sort')).filter((c) => /^[a-z0-9-]+$/.test(c.slug || ''));
const spages = await sb('spages', 'site_pages?select=slug,kind,title_uz,title_ru,desc_uz,desc_ru,body_uz,body_ru,image,created_at,updated_at&visible=eq.true&order=sort');
const articles = spages.filter((p) => p.kind === 'article' && /^[a-z0-9-]{2,60}$/.test(p.slug || ''));
// futerdagi "Hududlar": bazada sahifasi bor hududiy sahifalar (React futeri bilan bir xil)
const regionPages = REGION_SLUGS.map((s) => spages.find((x) => x.slug === s && x.kind !== 'article')).filter(Boolean);
// /biz-haqimizda to'liq matni: admin "Sahifalar"dagi "biz-haqimizda" yozuvi (bo'lmasa — avvalgidek)
const aboutPage = spages.find((x) => x.slug === 'biz-haqimizda' && x.kind !== 'article');
const prods = (await sb('prods', 'site_products?select=id,slug,category_id,name_uz,name_ru,desc_uz,desc_ru,price,images,size,material,updated_at&visible=eq.true&order=sort.asc,created_at.desc'))
  .filter((p) => /^[a-z0-9][a-z0-9-]{0,99}$/.test(p.slug || ''));
const sections = (await sb('sections', 'site_sections?select=key,type,content,sort&enabled=eq.true&order=sort')).filter((s) => (s.sort ?? 0) < 100);
const news = await sb('news', 'site_news?select=id,title_uz,title_ru,body_uz,body_ru,created_at&published=eq.true&order=created_at.desc&limit=20');
const reviews = await sb('reviews', 'rpc/site_reviews_public', { p_limit: 1 });
const reviewCount = Number((Array.isArray(reviews) ? reviews[0] : reviews)?.count) || 0;
// ixtiyoriy ma'lumotlar: bo'lmasa (jadval yo'q / xato) — sayt baribir yig'iladi, shu qism chiqmaydi
async function sbOptional(key, q) {
  try { return await sb(key, q); } catch (e) { console.warn(`prerender: ${key} olinmadi (${e?.message || e}) — shu qism chiqmaydi`); return []; }
}
const dbTexts = await sbOptional('texts', 'site_texts?select=key,uz,ru');
const portfolio = (await sbOptional('portfolio', 'site_portfolio?select=id,title_uz,title_ru,material_uz,material_ru,size,design_uz,design_ru,region_uz,region_ru,images,alt_uz,alt_ru,product_id,updated_at&visible=eq.true&order=sort.asc,created_at.desc'))
  .map((x) => ({ ...x, images: Array.isArray(x.images) ? x.images.filter((u) => typeof u === 'string' && /^https:\/\//.test(u)) : [] }));

/** Saytdagi qisqa matnlar: src/lib/texts.ts (standart) + admin "Matnlar"da o'zgartirilganlari — React bilan bir xil */
if (!portfolio.length) NAV.splice(NAV.findIndex(([r]) => r === 'portfolio'), 1);

function loadTexts(rows) {
  const src = fs.readFileSync(path.resolve('src/lib/texts.ts'), 'utf8');
  const start = src.indexOf('= {', src.indexOf('DEFAULT_TEXTS'));
  const obj = Function(`"use strict"; return (${src.slice(start + 2, src.lastIndexOf('};') + 1)});`)();
  for (const r of rows || []) if (r && r.key) obj[r.key] = { ...(obj[r.key] || {}), uz: r.uz || obj[r.key]?.uz || '', ru: r.ru || obj[r.key]?.ru || '' };
  return obj;
}
const TX = loadTexts(dbTexts);
/** matn (HTML uchun tayyor) */
const tx = (k, lang) => esc((TX[k] && (TX[k][lang] || TX[k].uz)) || '');
// mahsuloti bor toifalar — sahifa va menyu shulardan
const cats = catsAll.filter((c) => prods.some((p) => p.category_id === c.id));
const sec = (type) => sections.find((s) => s.type === type)?.content || {};
const imgs = (p) => (Array.isArray(p?.images) ? p.images.filter((x) => typeof x === 'string' && /^https:\/\//.test(x)) : []);
const firstImg = (p) => imgs(p)[0] || '';
const ogDefault = firstImg(prods[0]);
const catOf = (p) => catsAll.find((c) => c.id === p.category_id);
const site = S.site_name || 'MARMAR';

// ---------- rasmlar: kichik WebP nusxalar ----------
const MEDIA = `${SB_URL}/storage/v1/object/public/site-media/`;
const WIDTHS = [400, 720, 1080];
/** { "product/2026/x.png": [asl eni, asl bo'yi, [nusxa enlari]] } */
async function buildImageMap() {
  let prev = {}, pending = {};
  for (const f of [path.resolve('../img-map.json')]) {
    try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); prev = j.m || {}; pending = j.d || {}; break; } catch { /* yo'q */ }
  }
  // mahsulot, portfolio va bosh sahifa (hero) rasmlari
  const heroC = sec('hero');
  const all = [...prods.flatMap(imgs), ...portfolio.flatMap((x) => x.images), ...[heroC.image, heroC.image_mobile].filter((u) => typeof u === 'string')];
  const want = [...new Set(all.filter((u) => u.startsWith(MEDIA) && !u.includes('?')).map((u) => u.slice(MEDIA.length)))];
  const map = {};
  let made = 0, kept = 0, skipped = 0;
  let sharp = null;
  if ((SERVICE_KEY || IMG_DIR) && !FIXTURE) {
    try { sharp = (await import('sharp')).default; } catch (e) { console.warn('prerender: sharp yuklanmadi, rasm nusxalari yasalmaydi:', e.message); }
  }
  for (const key of want) {
    if (Array.isArray(prev[key])) { map[key] = prev[key]; kept++; continue; }
    if (!sharp) { skipped++; continue; }
    try {
      const r = await fetch(MEDIA + key.split('/').map(encodeURIComponent).join('/'), { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`yuklab olinmadi: ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      const meta = await sharp(buf).rotate().metadata();
      const ow = meta.autoOrient?.width || meta.width, oh = meta.autoOrient?.height || meta.height;
      if (!ow || !oh) throw new Error('oʻlchami aniqlanmadi');
      const ws = WIDTHS.filter((x) => x < ow);
      if (!ws.length || ws[ws.length - 1] < ow * 0.9) ws.push(Math.min(ow, WIDTHS[WIDTHS.length - 1]));
      const widths = [...new Set(ws)].filter((x) => x <= WIDTHS[WIDTHS.length - 1]);
      for (const wd of widths) {
        const out = await sharp(buf).rotate().resize({ width: wd, withoutEnlargement: true }).webp({ quality: 66, effort: 5 }).toBuffer();
        await uploadVariant(variantPath(key, wd), out);
      }
      map[key] = [ow, oh, widths];
      made++;
    } catch (e) {
      console.warn(`prerender: rasm nusxasi yasalmadi (${key}):`, e.message);
      skipped++;
    }
  }
  // Saytda endi ishlatilmaydigan rasmlarning nusxalari o'chiriladi (masalan, xodimlar rasmni almashtirsa:
  // eski rasm nusxasi ochiq qolmasligi kerak). Kalit bo'lmasa yoki o'chirish o'xshamasa — ro'yxat
  // img-map.json ning "d" qismida qoladi va keyingi yig'ishda yana urinib ko'riladi.
  const gone = { ...pending };
  for (const [k, e] of Object.entries(prev)) if (!want.includes(k) && Array.isArray(e?.[2])) gone[k] = e[2];
  for (const k of want) delete gone[k];
  const left = {};
  let removed = 0;
  for (const [k, widths] of Object.entries(gone)) {
    const paths = (Array.isArray(widths) ? widths : []).map((w) => variantPath(k, w));
    if (!paths.length) continue;
    if (!(SERVICE_KEY || IMG_DIR) || FIXTURE) { left[k] = widths; continue; }
    try { await deleteVariants(paths); removed++; } catch (e) { console.warn(`prerender: eski nusxa oʻchirilmadi (${k}):`, e.message); left[k] = widths; }
  }
  console.log(`prerender: rasmlar — ${made} ta yangi, ${kept} ta avvalgidan, ${skipped} ta asl holida, ${removed} ta eski rasm nusxalari oʻchirildi${Object.keys(left).length ? `, ${Object.keys(left).length} tasi navbatda` : ''}`);
  return { m: map, d: left };
}

async function deleteVariants(paths) {
  if (IMG_DIR) { for (const p of paths) fs.rmSync(path.join(IMG_DIR, p), { force: true }); return; }
  const headers = { apikey: SERVICE_KEY, 'Content-Type': 'application/json' };
  if (!SERVICE_KEY.startsWith('sb_')) headers.Authorization = `Bearer ${SERVICE_KEY}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/site-media`, { method: 'DELETE', headers, body: JSON.stringify({ prefixes: paths }), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
}

async function uploadVariant(objPath, buf) {
  if (IMG_DIR) { const f = path.join(IMG_DIR, objPath); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); return; }
  const headers = { apikey: SERVICE_KEY, 'Content-Type': 'image/webp', 'cache-control': 'max-age=31536000', 'x-upsert': 'true' };
  if (!SERVICE_KEY.startsWith('sb_')) headers.Authorization = `Bearer ${SERVICE_KEY}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/site-media/${objPath}`, { method: 'POST', headers, body: buf, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`yuklanmadi ${objPath}: ${r.status} ${(await r.text()).slice(0, 200)}`);
}
const { m: IMG_M, d: IMG_D } = await buildImageMap();
const IMG = { b: MEDIA, m: IMG_M };
const imgMapJson = JSON.stringify(IMG).replace(/</g, '\\u003c');
// React ham shu ro'yxatdan foydalanadi (src/lib/img.tsx) — har bir sahifaga qo'shiladi
tpl = tpl.replace('</head>', `  <script>window.__IMG=${imgMapJson}</script>\n  </head>`);
/** <img> uchun srcset/sizes/width/height atributlari (nusxa bo'lmasa — faqat src) */
/** ro'yxat sahifalari: birinchi qatordagi 2 ta karta rasmi oldindan (faqat kichik nusxa bo'lsa — asl rasm og'ir) */
function cardPreload(list) {
  return list.slice(0, 2).map((p) => { const u = firstImg(p); const v = u && imgVariants(u, IMG); return v ? `<link rel="preload" as="image" href="${esc(u)}" imagesrcset="${esc(v.srcset)}" imagesizes="${esc(IMG_SIZES.card)}" />` : ''; }).filter(Boolean).join('\n    ');
}
function imgAttr(u, sizes) {
  const v = imgVariants(u, IMG);
  return v ? `src="${esc(u)}" srcset="${esc(v.srcset)}" sizes="${esc(sizes)}" width="${v.w}" height="${v.h}"` : `src="${esc(u)}"`;
}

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
const LOGO = S.logo && /^https:\/\//.test(S.logo) ? S.logo : ORIGIN + '/favicon.png';
function bizGraph(lang) {
  const tg = String(S.telegram || '').replace(/^@/, '');
  const org = {
    '@type': 'Organization', '@id': ORIGIN + '/#org', name: site, url: ORIGIN + '/', logo: LOGO,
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
      url: abs(lang, ''), image: ogDefault || LOGO, logo: LOGO,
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
  }).join('')}${S.telegram ? `<p>${w('tg', lang)}: <a href="https://t.me/${esc(String(S.telegram).replace(/^@/, ''))}">${esc(S.telegram)}</a></p>` : ''}</section>`
    + (regionPages.length ? `<section><h2>${esc(T('Hududlar', 'Регионы')[lang])}</h2><ul>${regionPages.map((x) => `<li><a href="${href(lang, x.slug)}">${esc(L(x, 'title', lang))}</a></li>`).join('')}</ul></section>` : '');
}

// ---------- umumiy qismlar ----------
const prodLi = (p, lang) => `<li><a href="${href(lang, 'mahsulot/' + p.slug)}">${esc(L(p, 'name', lang))}</a>${p.size ? ` — ${w('size', lang).toLowerCase()} ${esc(p.size)}` : ''} — ${p.price ? som(p.price, lang) : w('onRequest', lang)}</li>`;
const prodList = (list, lang) => list.length ? `<ul>${list.map((p) => prodLi(p, lang)).join('')}</ul>` : `<p>${w('empty', lang)}</p>`;
const catList = (lang) => cats.length ? `<ul>${cats.map((c) => `<li><a href="${href(lang, 'katalog/' + catSlug(c))}">${esc(L(c, 'name', lang))}</a></li>`).join('')}</ul>` : '';
const crumbs = (lang, items) => `<nav aria-label="breadcrumb"><p>${items.map(([r, n], i) => i === items.length - 1 ? esc(n) : `<a href="${href(lang, r)}">${esc(n)}</a>`).join(' › ')}</p></nav>`;
const crumbsLd = (lang, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([r, n], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(lang, r) })) });
const pageText = (p, lang) => `<h1>${esc(L(p, 'h1', lang))}</h1>${L(p, 'text', lang) ? `<p>${esc(L(p, 'text', lang))}</p>` : ''}`;
const day = (s) => String(s || '').slice(0, 10);
const dmy = (s) => { const d = day(s); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : ''; };

const written = new Set();
const sitemap = new Map(); // route -> { priority, lastmod }

// ---------- kirill varianti (src/seo/cyr.js — React bilan bir xil o'girish) ----------
const hasCyr = (route) => CYR_ON && isCyrRoute(route);
const cyrAbs = (route) => ORIGIN + cyrHref(route);
/** ichki havola: kirill varianti bor sahifaga — /uz-cyrl/..., qolganlari lotin manzilida qoladi */
function cyrLink(u) {
  if (!/^\/(?!\/)/.test(u) || /^\/(ru|uz-cyrl)(\/|$)/.test(u)) return u;
  const i = u.search(/[?#]/);
  const p = i < 0 ? u : u.slice(0, i);
  return isCyrRoute(p) ? cyrHref(p) + (i < 0 ? '' : u.slice(i)) : u;
}
/** HTML bo'lagi: teglar orasidagi matn va alt/title/aria-label kirillga; havolalar cyrLink bilan (script/style — o'zgarmaydi) */
function cyrHtml(html) {
  return String(html).split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>)/).map((part, i) => {
    if (i % 2 === 0) return cyr(part);
    if (/^<(script|style)/i.test(part)) return part;
    return part.replace(/\s(alt|title|aria-label)="([^"]*)"/g, (_, a, v) => ` ${a}="${cyr(v)}"`).replace(/\shref="([^"]*)"/g, (_, u) => ` href="${cyrLink(u)}"`);
  }).join('');
}
const LD_TEXT = new Set(['name', 'description', 'text', 'headline', 'streetAddress', 'addressLocality', 'addressRegion']);
/** Schema.org: matnlar kirillga, kirill varianti bor sahifalar manzili /uz-cyrl/ ga (Organization manzili o'zgarmaydi) */
function cyrLd(o) {
  if (Array.isArray(o)) return o.map(cyrLd);
  if (!o || typeof o !== 'object') return o;
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string' && LD_TEXT.has(k)) r[k] = cyr(v);
    else if (typeof v === 'string' && ['url', 'item', 'mainEntityOfPage'].includes(k) && o['@type'] !== 'Organization' && v.startsWith(ORIGIN + '/')) r[k] = ORIGIN + cyrLink(v.slice(ORIGIN.length));
    else if (k === 'inLanguage' && v === 'uz') r[k] = 'uz-Cyrl';
    else r[k] = cyrLd(v);
  }
  return r;
}
const cyrLdScripts = (html) => String(html).replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (_, j) => ldScript(cyrLd(JSON.parse(j))));

function fileFor(lang, route) {
  const pre = lang === 'ru' ? 'ru' : lang === 'uz-Cyrl' ? 'uz-cyrl' : '';
  const base = pre ? (route ? `${pre}/${route}` : pre) : route;
  if (!base) return [path.join(DIST, 'index.html')];
  const files = [path.join(DIST, `${base}.html`)];
  // /katalog ham, /katalog/ ham 200 bilan ochilsin (ichma-ich bo'lmagan manzillar uchun)
  if (!route.includes('/')) files.push(path.join(DIST, base, 'index.html'));
  return files;
}

/** noindex: true — sahifa ochiladi, lekin qidiruvga kirmaydi va sitemap'ga yozilmaydi */
/** lead — sayt ko'rinishidagi birinchi ekran (hozircha bosh sahifa): React chizgan bilan bir xil o'lchamda bo'lgani uchun
 *  LCP birinchi chizishdayoq hisoblanadi, sayt chizilganda sakrash ham bo'lmaydi */
function write(route, lang, opts) {
  emit(route, lang, opts, false);
  // o'zbekcha kirill varianti (/uz-cyrl/...): shu sahifaning o'zbekcha matni kirillga o'girilgan nusxasi
  if (lang === 'uz' && hasCyr(route)) {
    emit(route, lang, opts, true);
    if (!opts.noindex) cyrWritten.add(route);
  }
}

/** sahifa sarlavhasidagi til havolalari (joriy tildan boshqalari) */
function langLinks(route, cur) {
  const list = [['uz', abs('uz', route), 'Oʻzbekcha'], ...(hasCyr(route) ? [['uz-Cyrl', cyrAbs(route), 'Ўзбекча']] : []), ['ru', abs('ru', route), 'Русский']];
  return list.filter(([l]) => l !== cur).map(([l, u, n]) => `<a href="${u.slice(ORIGIN.length)}" hreflang="${l}" lang="${l}">${n}</a>`).join(' · ');
}

function emit(route, lang, { title, desc, body, image, priority = '0.6', extraHead = '', lastmod = '', noindex = false, lead = '' }, cy) {
  const hl = cy ? 'uz-Cyrl' : lang;
  const url = cy ? cyrAbs(route) : abs(lang, route);
  const C = cy ? cyrHtml : (x) => x;
  if (cy) { title = cyr(title); desc = cyr(desc); extraHead = cyrLdScripts(extraHead); }
  let h = tpl;
  h = h.replace(/<html lang="[a-z]+"/, `<html lang="${hl}"`);
  // ruscha va kirill sahifa: kirill shrift fayllari ham oldindan yuklanadi (src/fonts.css; қ, ғ, ҳ — "cyrillic-ext" faylida)
  h = h.replace('<!--fonts-ru-->', lang === 'ru' || cy
    ? (cy ? ['lora-cyrillic', 'manrope-cyrillic', 'manrope-cyrillic-ext'] : ['lora-cyrillic', 'manrope-cyrillic']).map((f) => `<link rel="preload" href="/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin />`).join('\n    ')
    : '');
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
  // kompaniya va filiallar (Schema.org) — admin paneldagi filiallar ma'lumotidan
  const LD_RE = /<!-- Google va Yandex uchun[^>]*-->\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/;
  const biz = ldScript(cy ? cyrLd(bizGraph('uz')) : bizGraph(lang));
  h = LD_RE.test(h) ? h.replace(LD_RE, biz) : h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, biz);
  const head = [
    ...(noindex ? ['<meta name="robots" content="noindex, follow" />'] : []),
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="uz" href="${abs('uz', route)}" />`,
    ...(hasCyr(route) ? [`<link rel="alternate" hreflang="uz-Cyrl" href="${cyrAbs(route)}" />`] : []),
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
  // JavaScriptsiz ham o'qiladigan matn. data-pre — shu HTML qaysi manzil uchun yozilgani:
  // manzil mos kelsa, sayt ma'lumot kelguncha shu matnni ko'rsatib turadi (bo'sh ekran o'rniga), src/main.tsx.
  // Tizim shrifti va margin o'rniga padding: veb-shrift almashganda va sayt chizilganda sahifa siljimaydi (CLS).
  const langs = langLinks(route, hl);
  const header = `<header><p><a href="${cy ? cyrHref('') : href(lang, '')}"><strong>${esc(site)}</strong></a> · ${langs}</p></header>`;
  const nav = C(`<nav><ul>${NAV.map(([r, n]) => `<li><a href="${href(lang, r)}">${esc(n[lang])}</a></li>`).join('')}</ul></nav>`);
  const pre = (cy ? cyrHref(route) : href(lang, route)).replace(/(.)\/$/, '$1');
  const box = "max-width:860px;margin:0 auto;padding:32px 20px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#22303a;line-height:1.6";
  const main = C(body), foot = C(branchesHtml(lang));
  // homeLead'dagi <!--langs--> o'rniga til havolalari (kirillga o'girilgandan keyin — "Oʻzbekcha" lotincha qoladi)
  const leadHtml = lead ? C(lead).replace('<!--langs-->', `<span class="text-sm font-bold">${langs}</span>`) : '';
  h = h.replace('<div id="root"></div>', lead
    ? `<div id="root"><div data-pre="${esc(pre)}">${leadHtml}<div style="${box}"><main>${main}</main>${nav}<footer>${foot}</footer></div></div></div>`
    : `<div id="root"><div data-pre="${esc(pre)}" style="${box}">${header}<main>${main}</main>${nav}<footer>${foot}</footer></div></div>`);
  for (const f of fileFor(hl, route)) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, h);
  }
  const top = lang === 'ru' ? 'ru' : cy ? 'uz-cyrl' : route.split('/')[0];
  if (top) { written.add(top); if (lang === 'ru' || cy || !route.includes('/')) written.add(`${top}.html`); }
  if (!noindex && !sitemap.has(route)) sitemap.set(route, { priority, lastmod });
}

/** eski manzil -> yangi manzil (GitHub Pages 301 bera olmaydi: canonical + darhol yo'naltirish) */
function redirect(fromRoute, toUrlPath, label) {
  const to = ORIGIN + toUrlPath;
  const h = `<!doctype html><html lang="${toUrlPath.startsWith("/ru") ? "ru" : "uz"}"><head><meta charset="utf-8"><title>${esc(label)} — ${esc(site)}</title>`
    + `<link rel="canonical" href="${to}"><meta name="robots" content="noindex, follow"><meta http-equiv="refresh" content="0; url=${toUrlPath}">`
    + `<script>location.replace(${JSON.stringify(toUrlPath)}+location.search+location.hash)</script></head>`
    + `<body><p><a href="${toUrlPath}">${esc(label)}</a></p></body></html>`;
  const f = path.join(DIST, `${fromRoute}.html`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, h);
  written.add(fromRoute.split('/')[0]);
}

/** rasm bo'lmaganda hero chizmasi (src/public/sections.tsx HeroArt bilan bir xil) */
const HERO_ART = '<svg viewBox="0 0 300 290" class="h-full w-auto max-w-full" role="img" aria-label="Ravoq ichida yodgorlik tosh"> <path class="ha-fill ha-frame" d="M30 290V120Q30 50 150 14Q270 50 270 120v170" stroke-width="3" /> <path class="ha-frame2" d="M46 290V124Q46 66 150 32Q254 66 254 124v166" fill="none" stroke-width="1.5" stroke-dasharray="2 5" /> <path class="ha-star" d="M150 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" /> <rect class="ha-base" x="70" y="268" width="160" height="22" rx="3" /> <path class="ha-stone" d="M92 268V120q0-34 58-34t58 34v148Z" /> <path class="ha-line" d="M102 258V124q0-26 48-26t48 26v134Z" fill="none" /> <path class="ha-moon" d="M156 108a8 8 0 1 0 0 13a6.5 6.5 0 1 1 0-13Z" /> <rect class="ha-ink" x="116" y="136" width="68" height="5" rx="2.5" /> <rect class="ha-ink" x="124" y="150" width="52" height="4" rx="2" opacity=".7" /> <rect class="ha-ink" x="130" y="166" width="40" height="3" rx="1.5" opacity=".55" /> <rect class="ha-ink" x="120" y="182" width="60" height="3" rx="1.5" opacity=".45" /> </svg>';
const ICON_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
const ICON_SEND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';
/** bosh sahifaning birinchi ekrani: sarlavha paneli va hero (klasslar React'dagi bilan bir xil — src/public/HomeBlocks.tsx) */
function homeLead(lang, hero, h1, tagline) {
  const c = sec('hero');
  const img = c.image || c.image_mobile || '';
  const nBr = BR.filter((b) => b.name_uz || b.address_uz).length;
  const hours = lang === 'ru' ? S.hours_ru || S.hours_uz : S.hours_uz;
  const rel = (u, d) => { const x = String(u || d); return /^https?:/.test(x) ? x : href(lang, x.replace(/^\//, '')); };
  const brRu = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'филиал' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'филиала' : 'филиалов');
  return `<div class="nat site" style="min-height:0">`
    + `<header class="n-header"><div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:h-20">`
    + `<a href="${href(lang, '')}" class="n-serif text-[24px] font-semibold tracking-[0.14em] text-[color:var(--ink)] md:text-[28px]">${esc(site)}</a>`
    + `<!--langs--></div></header>`
    + `<section class="m-dark m-hero"><div class="m-wrap m-hero-in"><div>`
    + `<div class="m-eyebrow">${tx('home.eyebrow', lang)}</div><h1>${esc(h1)}</h1>`
    + (tagline ? `<p class="m-tagline">${esc(tagline)}</p>` : '') + (hero.subtitle ? `<p class="m-desc">${esc(hero.subtitle)}</p>` : '')
    + `<div class="m-cta">`
    + (hero.btn1 ? `<a href="${rel(c.btn1_link, '/katalog')}" class="m-btn m-btn-light">${esc(hero.btn1)}${ICON_ARROW}</a>` : '')
    + (hero.btn2 ? `<a href="${rel(c.btn2_link, '/kalkulyator')}" class="m-btn m-btn-line">${esc(hero.btn2)}</a>` : '')
    + (S.telegram ? `<a href="https://t.me/${esc(String(S.telegram).replace(/^@/, ''))}" class="m-btn m-btn-gold">${ICON_SEND}${tx('home.tg', lang)}</a>` : '')
    + `</div><div class="m-facts"><span>${tx('home.fact.workshop', lang)}</span>`
    + (nBr ? `<span>${lang === 'ru' ? `${nBr} ${brRu(nBr)}` : `${nBr} ta filial`}</span>` : '')
    + (hours ? `<span>${tx('home.fact.daily', lang)} ${esc(hours)}</span>` : '')
    + `</div></div>`
    + `<div class="m-hero-art${img ? ' photo' : ''}">${img ? `<img ${imgAttr(img, '(min-width: 900px) 560px, 92vw')} alt="${esc(h1)}" fetchpriority="high" decoding="sync">` : HERO_ART}</div>`
    + `</div></section></div>`;
}

const articleLi = (a, lang, withDesc) => `<li><a href="${href(lang, 'maqolalar/' + a.slug)}">${esc(L(a, 'title', lang))}</a>${withDesc ? ` — ${esc(L(a, 'desc', lang) || plain(L(a, 'body', lang), 120))}` : ''}</li>`;

// /portfolio: har bir ish — foto (ALT bilan), nomi, materiali, o'lchami, dizayni, hududi
const pfRows = (x, lang) => [['pf.material', L(x, 'material', lang)], ['pf.size', x.size], ['pf.design', L(x, 'design', lang)], ['pf.region', L(x, 'region', lang)]].filter((r) => r[1]);
function portfolioHtml(lang) {
  return portfolio.map((x, i) => {
    const pic = imgs(x)[0];
    const rows = pfRows(x, lang);
    return `<article><h2>${esc(L(x, 'title', lang))}</h2>`
      + (pic ? `<img ${imgAttr(pic, '(min-width: 1000px) 400px, (min-width: 640px) 46vw, 92vw')} alt="${esc(L(x, 'alt', lang) || L(x, 'title', lang))}" loading="${i < 3 ? 'eager' : 'lazy'}" style="max-width:100%;height:auto;display:block;margin:12px 0">` : '')
      + (rows.length ? `<dl>${rows.map(([k, v]) => `<dt>${tx(k, lang)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '')
      + `<p><a href="${href(lang, 'buyurtma')}">${tx('pf.order', lang)}</a></p></article>`;
  }).join('');
}
// /biz-haqimizda: "about" bo'limi matni, nima uchun MARMAR, xizmatlar, ish bosqichlari
function aboutHtml(lang) {
  const about = sec('about')[lang] || {}, proc = sec('process')[lang] || {};
  const page = pages['biz-haqimizda'];
  return `<h1>${esc((aboutPage && L(aboutPage, 'title', lang)) || about.title || L(page, 'h1', lang))}</h1>${about.body ? `<p>${esc(about.body)}</p>` : ''}`
    + (aboutPage && L(aboutPage, 'body', lang) ? mdHtml(L(aboutPage, 'body', lang), lang) : '')
    + `<h2>${tx('home.why.title', lang)}</h2><ol>${[1, 2, 3, 4, 5, 6].filter((i) => TX[`home.why${i}.t`]).map((i) => `<li><strong>${tx(`home.why${i}.t`, lang)}</strong> — ${tx(`home.why${i}.d`, lang)}</li>`).join('')}</ol>`
    + `<h2>${tx('home.svc.title', lang)}</h2><ul>${[1, 2, 3, 4].map((i) => `<li><strong>${tx(`home.svc${i}.t`, lang)}</strong> — ${tx(`home.svc${i}.d`, lang)}</li>`).join('')}</ul>`
    + (Array.isArray(proc.steps) && proc.steps.length ? `<h2>${esc(proc.title || tx('home.steps.eyebrow', lang))}</h2><ol>${proc.steps.map((x) => `<li><strong>${esc(x.t)}</strong> — ${esc(x.d)}</li>`).join('')}</ol>` : '')
    + `<p><a href="${href(lang, 'aloqa')}">${w('branches', lang)}</a> · <a href="${href(lang, 'buyurtma')}">${w('order', lang)}</a></p>`;
}
// /aloqa: telefonlar, Telegram, ish vaqti (filiallar — pastki qismda, branchesHtml), ariza
function contactHtml(lang) {
  const tg = String(S.telegram || '').replace(/^@/, '');
  const hours = L(S, 'hours', lang);
  return `<ul>${(S.phones || []).map((p) => `<li>${w('phone', lang)}: <a href="tel:${e164(p)}">${esc(p)}</a></li>`).join('')}`
    + (tg ? `<li>${w('tg', lang)}: <a href="https://t.me/${esc(tg)}">${esc(S.telegram)}</a></li>` : '')
    + (hours ? `<li>${w('hours', lang)}: ${esc(hours)}</li>` : '') + '</ul>'
    + `<h2>${tx('order.next.title', lang)}</h2><ol>${[1, 2, 3, 4].map((i) => `<li>${tx(`order.next${i}`, lang)}</li>`).join('')}</ol>`
    + `<p><a href="${href(lang, 'buyurtma')}">${w('order', lang)}</a></p>`;
}

// ---------- sahifalar (har biri ikki tilda) ----------
for (const lang of LANGS) {
  const ru = lang === 'ru';
  // Bosh sahifa: React'dagi tuzilma bilan bir xil (src/public/HomePage.tsx): hero va 12 bo'lim
  const home = pages[''];
  const hero = sec('hero')[lang] || {}, prodSec = sec('products')[lang] || {}, proc = sec('process')[lang] || {}, about = sec('about')[lang] || {};
  const galSec = sec('gallery')[lang] || {}, contactSec = sec('contact')[lang] || {};
  const hmUz = sec('hero').uz || {};
  const h1 = hero.title || hmUz.title || L(home, 'h1', lang);
  const tagline = hero.tagline || hmUz.tagline || '';
  const has = (slug) => spages.some((x) => x.slug === slug && x.kind !== 'article');
  const svc = [['svc1', 'katalog'], ['svc2', has('portret') ? 'portret' : 'xizmatlar'], ['svc3', has('xizmatlar') ? 'xizmatlar' : 'buyurtma'], ...(S.sill?.enabled !== false ? [['svc4', 'padakolnik']] : [])];
  const faqPage = spages.find((x) => x.kind === 'faq' && faqItems(x.body_uz).length);
  const faqList = faqPage ? faqItems(L(faqPage, 'body', lang)).slice(0, 5) : [];
  const hm0 = staticMeta(home, lang, seo);
  write('', lang, {
    title: hm0.title, desc: hm0.desc, image: ogDefault, priority: '1.0',
    lead: homeLead(lang, hero, h1, tagline),
    // 1. katalog
    body: `<section><h2>${esc(prodSec.subtitle || prodSec.title || w('catalog', lang))}</h2><p>${tx('home.cat.note', lang)}</p>${cats.length ? `<h3>${w('cats', lang)}</h3>${catList(lang)}` : ''}<h3>${w('products', lang)}</h3>${prodList(prods, lang)}</section>`
      // 2. xizmatlar
      + `<section><h2>${tx('home.svc.title', lang)}</h2><p>${tx('home.svc.sub', lang)}</p><ul>${svc.map(([k, r]) => `<li><a href="${href(lang, r)}"><strong>${tx(`home.${k}.t`, lang)}</strong></a> — ${tx(`home.${k}.d`, lang)}</li>`).join('')}</ul></section>`
      // 3. nima uchun MARMAR
      + `<section><h2>${tx('home.why.title', lang)}</h2>${about.body ? `<p>${esc(about.body)}</p>` : ''}<ol>${[1, 2, 3, 4, 5, 6].filter((i) => TX[`home.why${i}.t`]).map((i) => `<li><strong>${tx(`home.why${i}.t`, lang)}</strong> — ${tx(`home.why${i}.d`, lang)}</li>`).join('')}</ol></section>`
      // 4. portfolio (faqat ish bo'lsa)
      + (portfolio.length ? `<section><h2>${esc(galSec.title || tx('home.pf.eyebrow', lang))}</h2><ul>${portfolio.slice(0, 3).map((x) => `<li><strong>${esc(L(x, 'title', lang))}</strong>${[L(x, 'material', lang), x.size, L(x, 'region', lang)].filter(Boolean).length ? ` — ${esc([L(x, 'material', lang), x.size, L(x, 'region', lang)].filter(Boolean).join(', '))}` : ''}</li>`).join('')}</ul></section>` : '')
      // 5. kalkulyator
      + `<section><h2>${tx('home.calc.title', lang)}</h2><p>${tx('home.calc.sub', lang)}</p><p>${S.calc?.enabled !== false ? `<a href="${href(lang, 'kalkulyator')}">${tx('home.calc.btn', lang)}</a> · ` : ''}<a href="${href(lang, 'konstruktor')}">${tx('home.calc.con', lang)}</a></p></section>`
      // 6. buyurtma bosqichlari
      + `<section><h2>${esc(proc.title || tx('home.steps.eyebrow', lang))}</h2>${Array.isArray(proc.steps) && proc.steps.length ? `<ol>${proc.steps.map((x) => `<li><strong>${esc(x.t)}</strong> — ${esc(x.d)}</li>`).join('')}</ol>` : ''}<ul>${[1, 2, 3].map((i) => `<li><strong>${tx(`home.term${i}.b`, lang)}</strong> — ${tx(`home.term${i}.s`, lang)}</li>`).join('')}</ul></section>`
      // 7. masofaviy buyurtma
      + `<section><h2>${tx('home.remote.title', lang)}</h2><p>${tx('home.remote.sub', lang)}</p><ol>${[1, 2, 3, 4].map((i) => `<li><strong>${tx(`home.remote${i}.t`, lang)}</strong> — ${tx(`home.remote${i}.d`, lang)}</li>`).join('')}</ol>${has('uzoqdan-buyurtma') ? `<p><a href="${href(lang, 'uzoqdan-buyurtma')}">${tx('home.remote.more', lang)}</a></p>` : ''}</section>`
      // 8. sharhlar — faqat real sharh bo'lsa (statik HTML'da havola)
      + (reviewCount ? `<section><h2>${tx('rev.title', lang)}</h2><p><a href="${href(lang, 'sharhlar')}">${tx('rev.all', lang)}</a></p></section>` : '')
      // 9. maqolalar
      + (articles.length ? `<section><h2>${tx('home.art.title', lang)}</h2><ul>${articles.slice(0, 3).map((a) => articleLi(a, lang, true)).join('')}</ul></section>` : '')
      // 10. savollar
      + (faqList.length ? `<section><h2>${esc(L(faqPage, 'title', lang))}</h2>${faqList.map((x) => `<h3>${esc(x.q)}</h3>${mdHtml(x.a, lang)}`).join('')}<p><a href="${href(lang, faqPage.slug)}">${tx('home.faq.more', lang)}</a></p></section>` : '')
      // 11 (filiallar) — pastki qismda (branchesHtml); 12. ariza
      + `<section><h2>${esc(contactSec.title || tx('order.title', lang))}</h2>${contactSec.subtitle ? `<p>${esc(contactSec.subtitle)}</p>` : ''}<ol>${[1, 2, 3, 4].map((i) => `<li>${tx(`order.next${i}`, lang)}</li>`).join('')}</ol><p><a href="${href(lang, 'buyurtma')}">${w('order', lang)}</a></p></section>`,
  });

  for (const [route, p] of Object.entries(pages)) {
    if (!route) continue;
    let body = pageText(p, lang);
    if (route === 'maqolalar') body += `<ul>${articles.map((a) => articleLi(a, lang, true)).join('')}</ul>`;
    if (route === 'katalog') body += `${cats.length ? `<h2>${w('cats', lang)}</h2>${catList(lang)}` : ''}<h2>${w('products', lang)}</h2>${prodList(prods, lang)}`;
    if (route === 'yangiliklar' && news.length) body += `<ul>${news.map((n) => `<li><strong>${esc(L(n, 'title', lang))}</strong>${L(n, 'body', lang) ? ` — ${esc(plain(L(n, 'body', lang), 200))}` : ''}</li>`).join('')}</ul>`;
    if (route === 'portfolio') body += portfolio.length ? portfolioHtml(lang) : `<p>${tx('pf.page.empty', lang)}</p><p><a href="${href(lang, 'katalog')}">${w('catalog', lang)}</a></p>`;
    if (route === 'biz-haqimizda') body = aboutHtml(lang);
    if (route === 'aloqa') body += contactHtml(lang);
    // kalkulyator va padakolnik: vosita ostidagi matn — admin "Sahifalar"dagi shu slug'li yozuv (React'dagi ToolText bilan bir xil);
    // faqat joriy tildagi matn (ruscha bo'sh bo'lsa /ru/ sahifaga o'zbekcha matn qo'yilmaydi)
    if (route === 'kalkulyator' || route === 'padakolnik') {
      const tp = spages.find((x) => x.slug === route && x.kind !== 'article');
      const tb = tp ? String(tp[`body_${lang}`] || '') : '';
      if (tb) body += mdHtml(tb, lang);
    }
    // bo'sh yoki xizmat sahifalari qidiruvga kirmaydi (yupqa sahifa), lekin ochiladi
    const noindex = route === 'kuzatish' || (route === 'sharhlar' && !reviewCount) || (route === 'yangiliklar' && !news.length) || (route === 'portfolio' && !portfolio.length);
    const lowPrio = ['buyurtma', 'maxfiylik'].includes(route);
    const m = route === 'biz-haqimizda' && aboutPage ? sitePageMeta(aboutPage, lang, site) : staticMeta(p, lang);
    const pfImg = route === 'portfolio' ? firstImg(portfolio[0]) : '';
    write(route, lang, { title: m.title, desc: m.desc, body, image: pfImg || ogDefault, noindex, priority: route === 'katalog' ? '0.9' : lowPrio ? '0.3' : '0.7', extraHead: route === 'katalog' ? cardPreload(prods) : '' });
  }

  for (const c of cats) {
    const name = L(c, 'name', lang);
    const list = prods.filter((p) => p.category_id === c.id);
    const route = `katalog/${catSlug(c)}`;
    const items = [['', w('home', lang)], ['katalog', w('catalog', lang)], [route, name]];
    const m = categoryMeta(c, lang, site);
    write(route, lang, {
      title: m.title, desc: m.desc,
      image: firstImg(list[0]) || ogDefault, priority: '0.8', extraHead: [cardPreload(list), ldScript(crumbsLd(lang, items))].filter(Boolean).join('\n    '),
      body: crumbs(lang, items) + `<h1>${esc(name)}</h1>${c[`intro_${lang}`] ? mdHtml(c[`intro_${lang}`], lang) : ''}${prodList(list, lang)}<p><a href="${href(lang, 'katalog')}">${w('catalog', lang)}</a></p>`,
    });
  }

  for (const p of prods) {
    const name = L(p, 'name', lang), desc0 = L(p, 'desc', lang), cat = catOf(p);
    const price = p.price ? som(p.price, lang) : w('onRequest', lang);
    const meta = productMeta(p, cat, lang, site);
    const catShown = cat && cats.includes(cat);
    const items = [['', w('home', lang)], ['katalog', w('catalog', lang)], ...(catShown ? [[`katalog/${catSlug(cat)}`, L(cat, 'name', lang)]] : []), [`mahsulot/${p.slug}`, name]];
    const pics = imgs(p);
    const sizeTxt = p.size ? (ru ? `, размер ${p.size}` : `, oʻlchami ${p.size}`) : '';
    const extra = String(desc0 || '').replace(/\s+/g, ' ').trim() || (ru ? 'Изготовление, гравировка и установка.' : 'Tayyorlash, gravirovka va oʻrnatish.');
    const ld = {
      '@context': 'https://schema.org', '@type': 'Product', name, url: abs(lang, `mahsulot/${p.slug}`), sku: p.slug,
      ...(pics.length ? { image: pics } : {}), description: plain(`${name}${sizeTxt}. ${extra}`, 500), brand: { '@type': 'Brand', name: site },
      ...(p.material ? { material: p.material } : {}),
      ...(p.size ? { additionalProperty: [{ '@type': 'PropertyValue', name: ru ? 'Размер' : 'Oʻlchami', value: p.size }] } : {}),
      ...(p.price ? { offers: { '@type': 'Offer', price: Number(p.price), priceCurrency: 'UZS', availability: 'https://schema.org/InStock', url: abs(lang, `mahsulot/${p.slug}`), seller: { '@id': ORIGIN + '/#org' } } } : {}),
    };
    const related = prods.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 6);
    const tel = (BR[0] && BR[0].phone) || (S.phones || [])[0];
    // asosiy rasm (LCP) oldindan yuklanadi — React ham aynan shu srcset/sizes bilan chizadi
    const v0 = pics[0] && imgVariants(pics[0], IMG);
    const preload = pics[0] ? `<link rel="preload" as="image" href="${esc(pics[0])}"${v0 ? ` imagesrcset="${esc(v0.srcset)}" imagesizes="${esc(IMG_SIZES.main)}"` : ''} fetchpriority="high" />` : '';
    write(`mahsulot/${p.slug}`, lang, {
      title: meta.title, desc: meta.desc,
      image: firstImg(p) || ogDefault, priority: '0.8', lastmod: day(p.updated_at),
      extraHead: [preload, ldScript(ld), ldScript(crumbsLd(lang, items))].filter(Boolean).join('\n    '),
      body: crumbs(lang, items) + `<h1>${esc(name)}</h1>`
        + pics.map((u, i) => `<img ${imgAttr(u, IMG_SIZES.main)} alt="${esc(name)}${i ? ` — ${i + 1}` : ''}" loading="${i ? 'lazy' : 'eager'}" style="max-width:100%;height:auto;display:block;margin:12px 0">`).join('')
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
    const isArticle = sp.kind === 'article';
    const route = isArticle ? `maqolalar/${sp.slug}` : sp.slug;
    if (!isArticle && Object.prototype.hasOwnProperty.call(pages, sp.slug)) continue;
    const bodyMd = L(sp, 'body', lang);
    const title = L(sp, 'title', lang);
    const m = sitePageMeta(sp, lang, site);
    const items = [['', w('home', lang)], ...(isArticle ? [['maqolalar', w('articles', lang)]] : []), [route, title]];
    const lds = [crumbsLd(lang, items)];
    if (sp.kind === 'faq') {
      const qa = faqItems(bodyMd).filter((x) => x.q && x.a);
      if (qa.length) lds.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: plain(x.a, 1000) } })) });
    }
    if (isArticle) {
      // Muallif: ustaxona ustalari (kompaniya nomidan; usta ismi berilsa — Person bo'ladi)
      lds.push({
        '@context': 'https://schema.org', '@type': 'Article', headline: title.slice(0, 110), description: m.desc,
        ...(sp.image ? { image: [sp.image] } : {}),
        ...(sp.created_at ? { datePublished: sp.created_at } : {}), ...(sp.updated_at ? { dateModified: sp.updated_at } : {}),
        inLanguage: lang, mainEntityOfPage: abs(lang, route),
        author: { '@type': 'Organization', name: ru ? `мастера ${site}` : `${site} ustalari`, url: abs(lang, 'biz-haqimizda') },
        publisher: { '@type': 'Organization', '@id': ORIGIN + '/#org', name: site, logo: { '@type': 'ImageObject', url: LOGO } },
      });
    }
    // muallif (ustaxona ustalari) va sanalar — React'dagi ArticleDates bilan bir xil
    const author = `${ru ? 'Автор' : 'Muallif'}: <a href="${href(lang, 'biz-haqimizda')}">${esc(ru ? `мастера ${site}` : `${site} ustalari`)}</a>`;
    const dates = isArticle
      ? `<p>${author}${sp.created_at ? ` · <time datetime="${esc(sp.created_at)}">${w('published', lang)}: ${dmy(sp.created_at)}</time>` : ''}${sp.created_at && day(sp.updated_at) > day(sp.created_at) ? ` · <time datetime="${esc(sp.updated_at)}">${w('updated', lang)}: ${dmy(sp.updated_at)}</time>` : ''}</p>`
      : '';
    write(route, lang, {
      title: m.title, desc: m.desc, image: sp.image || ogDefault,
      extraHead: lds.map(ldScript).join('\n    '),
      priority: isArticle ? '0.6' : '0.8', lastmod: day(sp.updated_at),
      body: crumbs(lang, items) + `<h1>${esc(title)}</h1>${dates}${mdHtml(bodyMd, lang)}`
        + (REGION_SLUGS.includes(sp.slug) && prods.length ? `<h2>${w('catalog', lang)}</h2>${prodList([...prods].sort((a, b) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 4), lang)}` : ''),
    });
  }
}

// eski /mahsulot/<uuid> havolalari -> /mahsulot/<slug>
for (const p of prods) if (/^[0-9a-f-]{36}$/i.test(p.id || '')) redirect(`mahsulot/${p.id}`, `/mahsulot/${p.slug}`, p.name_uz);
// eski toifa manzillari (/katalog/granite) -> /katalog/granit; mahsulotsiz toifa -> /katalog
for (const c of catsAll) {
  const shown = cats.includes(c);
  for (const lang of LANGS) {
    const pre = lang === 'ru' ? 'ru/' : '';
    const target = href(lang, shown ? `katalog/${catSlug(c)}` : 'katalog');
    if (catSlug(c) !== c.slug) redirect(`${pre}katalog/${c.slug}`, target, L(c, 'name', lang));
    if (!shown) redirect(`${pre}katalog/${catSlug(c)}`, target, L(c, 'name', lang));
  }
}
// bazadan o'chirilgan, lekin ilgari sitemap'da bo'lgan inglizcha manzillar ham /katalog ga
for (const old of Object.keys(CAT_ALIAS)) {
  if (catsAll.some((c) => c.slug === old)) continue;
  for (const lang of LANGS) redirect(`${lang === 'ru' ? 'ru/' : ''}katalog/${old}`, href(lang, 'katalog'), w('catalog', lang));
}

// sitemap.xml (har bir sahifa ikki tilda, hreflang bilan) va robots.txt
// kirill varianti bor sahifalar: uchinchi manzil (/uz-cyrl/...) ham, hreflang="uz-Cyrl" bilan
const variants = (route) => [...LANGS.map((l) => [l, abs(l, route)]), ...(cyrWritten.has(route) ? [['uz-Cyrl', cyrAbs(route)]] : [])];
const alt = (route) => variants(route).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${u}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${abs('uz', route)}"/>`;
const urls = [];
for (const [route, s] of sitemap) for (const [, u] of variants(route)) urls.push(`  <url><loc>${u}</loc>${alt(route)}${s.lastmod ? `<lastmod>${s.lastmod}</lastmod>` : ''}<priority>${s.priority}</priority></url>`);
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
// keyingi yig'ish qaysi rasm nusxalari tayyorligini shu fayldan biladi
fs.writeFileSync(path.join(DIST, 'img-map.json'), JSON.stringify({ ...IMG, ...(Object.keys(IMG_D).length ? { d: IMG_D } : {}) }) + '\n');
written.add('sitemap.xml');
written.add('robots.txt');
written.add('img-map.json');
// ish jarayoni (workflow) qaysi fayllarni ildizga qo'shishini bilishi uchun
fs.writeFileSync(path.join(DIST, '.seo-files'), [...written].sort().join('\n') + '\n');
console.log(`prerender: ${sitemap.size} sahifa (sitemap) × ${LANGS.length} til + ${cyrWritten.size} ta kirill sahifa, ${cats.length}/${catsAll.length} toifa (mahsuloti borlari), ${prods.length} mahsulot, ${articles.length} maqola, ${BR.length} filial`);
