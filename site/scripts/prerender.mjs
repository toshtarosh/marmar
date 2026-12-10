// Yig'ishdan keyin: har bir sahifa uchun alohida HTML (qidiruv tizimlari uchun).
//
// GitHub Pages ichki manzillarga (masalan /katalog) 404 qaytaradi va sayt 404.html orqali ochiladi —
// Google va Yandex bunday sahifalarni indekslamaydi. Shu sababli dist/ ga katalog.html, padakolnik.html …
// yoziladi: ular 200 bilan ochiladi, har birida o'z sarlavhasi, izohi, canonical va oddiy matn bor
// (React yuklanganda bu matn odatdagi sahifa bilan almashadi). Shuningdek sitemap.xml va robots.txt.
import fs from 'node:fs';
import path from 'node:path';

const ORIGIN = 'https://toshtarosh.uz';
const DIST = path.resolve('dist');
const SB_URL = 'https://mjhthzxdctpdpsgpkawe.supabase.co';
// ommaviy (anon) kalit — saytning o'zida ham shu turadi
const SB_KEY = (fs.readFileSync('src/lib/supabase.ts', 'utf8').match(/DEFAULT_ANON = '([^']+)'/) || [])[1];

const pages = JSON.parse(fs.readFileSync('src/seo/pages.json', 'utf8'));
const tpl = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const som = (n) => `${Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ /g, ' ')} soʻm`;

async function sb(q) {
  if (!SB_KEY) return [];
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${q}`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, signal: AbortSignal.timeout(15000) });
    return r.ok ? await r.json() : [];
  } catch (e) {
    console.warn('prerender: maʼlumot olinmadi:', q.split('?')[0], e.message);
    return [];
  }
}

function mdInline(s) {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:\/|https?:|tel:|mailto:)[^)\s]*)\)/g, '<a href="$2">$1</a>');
}
function mdHtml(text) {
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
  return out.map((b) => b.t === 'p' ? `<p>${b.lines.map(mdInline).join('<br>')}</p>`
    : b.t === 'ul' || b.t === 'ol' ? `<${b.t}>${b.lines.map((x) => `<li>${mdInline(x)}</li>`).join('')}</${b.t}>`
    : `<${b.t}>${mdInline(b.lines[0])}</${b.t}>`).join('');
}
const plain = (s, max = 160) => {
  const t = String(s || '').replace(/^#+\s+/gm, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').trim();
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
};
const faqItems = (text) => String(text || '').replace(/\r/g, '').split(/^##\s+/m).map((s) => s.trim()).filter(Boolean)
  .map((s) => { const nl = s.indexOf('\n'); return nl < 0 ? { q: s, a: '' } : { q: s.slice(0, nl).trim(), a: s.slice(nl + 1).trim() }; });

const NAV = [
  ['', 'Bosh sahifa'], ['katalog', 'Katalog'], ['kalkulyator', 'Narx kalkulyatori'], ['konstruktor', 'Konstruktor'],
  ['padakolnik', 'Padakolnik'], ['xizmatlar', 'Xizmatlar'], ['uzoqdan-buyurtma', 'Uzoqdan buyurtma'], ['shartlar', 'Narx va shartlar'],
  ['savollar', 'Savollar'], ['maqolalar', 'Maqolalar'], ['sharhlar', 'Sharhlar'], ['buyurtma', 'Buyurtma berish'],
];
const navHtml = `<nav><ul>${NAV.map(([r, n]) => `<li><a href="/${r}">${esc(n)}</a></li>`).join('')}</ul></nav>`;

const written = new Set();
const sitemap = [];

function write(route, { title, desc, body, image, priority = '0.6', extraHead = '' }) {
  const url = ORIGIN + '/' + route;
  let h = tpl;
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
  if (seo.keywords) h = h.replace(/<meta name="keywords"[^>]*>\s*/, '').replace('</title>', `</title>\n    <meta name="keywords" content="${esc(seo.keywords)}" />`);
  const head = [
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="MARMAR" />',
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${esc(image || ORIGIN + '/favicon.png')}" />`,
    '<meta property="og:locale" content="uz_UZ" />',
    '<meta property="og:locale:alternate" content="ru_RU" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
  h = h.replace('</head>', `    ${head}${extraHead ? '\n    ' + extraHead : ''}\n  </head>`);
  // React yuklanguncha ko'rinadigan oddiy matn (createRoot uni almashtiradi)
  h = h.replace('<div id="root"></div>', `<div id="root"><main style="max-width:860px;margin:48px auto;padding:0 20px;font-family:Manrope,system-ui,sans-serif;color:#22303a;line-height:1.6">${body}${navHtml}</main></div>`);
  const file = route ? path.join(DIST, `${route}.html`) : path.join(DIST, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, h);
  if (route && !route.includes('/')) {
    // /katalog ham, /katalog/ ham 200 bilan ochilsin
    fs.mkdirSync(path.join(DIST, route), { recursive: true });
    fs.writeFileSync(path.join(DIST, route, 'index.html'), h);
    written.add(`${route}.html`);
  }
  if (route) written.add(route.split('/')[0]);
  sitemap.push({ url, priority });
}

const pageBody = (p) => `<h1>${esc(p.h1_uz)}</h1>${p.text_uz ? `<p>${esc(p.text_uz)}</p>` : ''}${p.text_ru ? `<p lang="ru">${esc(p.text_ru)}</p>` : ''}`;

const [settingsRow] = await sb('site_settings?select=value&key=eq.main');
const cats = await sb('site_categories?select=slug,name_uz,name_ru&visible=eq.true&order=sort');
const spages = await sb('site_pages?select=slug,kind,title_uz,title_ru,desc_uz,desc_ru,body_uz,body_ru,image&visible=eq.true&order=sort');
const articles = spages.filter((p) => p.kind === 'article');
const prods = await sb('site_products?select=id,name_uz,name_ru,desc_uz,desc_ru,price,images&visible=eq.true&order=sort');
const seo = settingsRow?.value?.seo || {};
const firstImg = (p) => (Array.isArray(p?.images) ? p.images.find((x) => typeof x === 'string' && /^https:\/\//.test(x)) : '') || '';
const ogDefault = firstImg(prods[0]);

// Bosh sahifa: admin panelidagi SEO matnlari
const home = pages[''];
write('', {
  title: seo.title_uz || home.title_uz, desc: seo.desc_uz || home.desc_uz, image: ogDefault, priority: '1.0',
  body: pageBody(home) + `<h2>Mahsulotlar</h2><ul>${prods.map((p) => `<li><a href="/mahsulot/${p.id}">${esc(p.name_uz)}</a> — ${som(p.price)}</li>`).join('')}</ul>`,
});

for (const [route, p] of Object.entries(pages)) {
  if (!route) continue;
  let body = pageBody(p);
  if (route === 'maqolalar') body += `<ul>${articles.map((a) => `<li><a href="/maqolalar/${a.slug}">${esc(a.title_uz)}</a> — ${esc(a.desc_uz || plain(a.body_uz, 120))}</li>`).join('')}</ul>`;
  if (route === 'katalog') body += `<ul>${cats.map((c) => `<li><a href="/katalog/${encodeURIComponent(c.slug)}">${esc(c.name_uz)}</a></li>`).join('')}</ul>`;
  const noIndexish = ['kuzatish', 'buyurtma', 'maxfiylik'].includes(route);
  write(route, { title: p.title_uz, desc: p.desc_uz, body, image: ogDefault, priority: route === 'katalog' ? '0.9' : noIndexish ? '0.3' : '0.7' });
}

for (const c of cats) {
  if (!/^[a-z0-9-]+$/.test(c.slug || '')) continue;
  write(`katalog/${c.slug}`, {
    title: `${c.name_uz} — katalog | MARMAR`, desc: `${c.name_uz}: granit va marmar mahsulotlari, rasmlar va narxlar. MARMAR, Jizzax.`, image: ogDefault, priority: '0.8',
    body: `<h1>${esc(c.name_uz)}</h1><p lang="ru">${esc(c.name_ru)}</p>`,
  });
}
for (const p of prods) {
  if (!/^[0-9a-f-]{36}$/i.test(p.id || '')) continue;
  const extra = String(p.desc_uz || '').replace(/\s+/g, ' ').trim() || 'Tayyorlash, gravirovka va oʻrnatish.';
  const desc = `${p.name_uz} — qabr toshi, narxi ${som(p.price)}. ${extra}`.slice(0, 160);
  write(`mahsulot/${p.id}`, {
    title: `${p.name_uz} qabr toshi — ${som(p.price)} | MARMAR`, desc, image: firstImg(p) || ogDefault, priority: '0.8',
    body: `<h1>${esc(p.name_uz)}</h1><p>Narxi: ${som(p.price)}</p>${p.desc_uz ? `<p>${esc(p.desc_uz)}</p>` : ''}${p.desc_ru ? `<p lang="ru">${esc(p.desc_ru)}</p>` : ''}`,
  });
}

// Admin paneldagi "Sahifalar": Xizmatlar, Uzoqdan buyurtma, ... va maqolalar
for (const sp of spages) {
  if (!/^[a-z0-9-]{2,60}$/.test(sp.slug || '')) continue;
  const route = sp.kind === 'article' ? `maqolalar/${sp.slug}` : sp.slug;
  if (sp.kind !== 'article' && Object.prototype.hasOwnProperty.call(pages, sp.slug)) continue;
  let extraHead = '';
  if (sp.kind === 'faq') {
    const items = faqItems(sp.body_uz).filter((x) => x.q && x.a);
    const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: plain(x.a, 1000) } })) };
    extraHead = `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
  }
  write(route, {
    title: `${sp.title_uz} — MARMAR`, desc: sp.desc_uz || plain(sp.body_uz), image: sp.image || ogDefault, extraHead,
    priority: sp.kind === 'article' ? '0.6' : '0.8',
    body: `<h1>${esc(sp.title_uz)}</h1>${mdHtml(sp.body_uz)}${sp.body_ru ? `<div lang="ru"><h2>${esc(sp.title_ru)}</h2>${mdHtml(sp.body_ru)}</div>` : ''}`,
  });
}

// sitemap.xml va robots.txt
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((s) => `  <url><loc>${s.url}</loc><priority>${s.priority}</priority></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *
Allow: /
Disallow: /admin
Disallow: /ustaxona/
Disallow: /ilova/
Disallow: /kabinet

Sitemap: ${ORIGIN}/sitemap.xml
`);
written.add('sitemap.xml');
written.add('robots.txt');
// ish jarayoni (workflow) qaysi fayllarni ildizga qo'shishini bilishi uchun
fs.writeFileSync(path.join(DIST, '.seo-files'), [...written].sort().join('\n') + '\n');
console.log(`prerender: ${sitemap.length} sahifa, ${cats.length} toifa, ${prods.length} mahsulot`);
