import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Eye, Instagram, MapPin, Menu, Moon, Phone, Send, Sun, X } from 'lucide-react';
import { useTheme, DARK_BG } from '../lib/theme';
import { mapHref } from '../features/branchMap';
import { useSite } from '../lib/site';
import { getConsent, setConsent, setTrackingEnabled, trackPage, type Consent } from '../lib/tracking';
import { metrikaHit } from '../lib/metrika';
import { googleHit, installClickTracking } from '../lib/analytics';
import SEO_PAGES from '../seo/pages.json';
import { INFO_SLUGS, REGION_SLUGS } from './InfoPages';
import { categoryMeta, findCat, productMeta, sitePageMeta, staticMeta } from '../seo/meta.js';
import { cls, instagramHref, phoneHref, telegramHref } from '../lib/format';
import { SEASON } from '../app/season';
import Landscape from '../app/Landscape';
import '../app/app.css';
import '../app/dark.css';
import '../app/theme.css';
import './site-theme.css';
import { findProduct } from '../lib/types';
import { CYR_MODE, goCyr, setLangLinks } from '../lib/langUrl';
import { cyr, isCyrRoute } from '../seo/cyr.js';

const SITE_DAY_BG = '#f5f3ef';

type SeoPage = { title_uz: string; title_ru: string; desc_uz: string; desc_ru: string };

/** Ilovadagi barcha sahifa yo'llarining birinchi qismi (App.tsx) — qolganlari "topilmadi" */
const ROUTES = new Set(['', 'katalog', 'mahsulot', 'buyurtma', 'kabinet', 'maxfiylik', 'maqolalar', 'konstruktor', 'kalkulyator', 'padakolnik', 'kuzatish', 'yangiliklar', 'sharhlar', 'portfolio', 'biz-haqimizda', 'aloqa', ...INFO_SLUGS, ...REGION_SLUGS]);

/** <meta name="robots">: noindex bo'lsa qo'yiladi, aks holda olib tashlanadi */
function setRobots(noindex: boolean) {
  let m = document.head.querySelector('meta[name="robots"]');
  if (!noindex) { m?.remove(); return; }
  if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m); }
  m.setAttribute('content', 'noindex, follow');
}

export default function PublicLayout() {
  const { ready, error, settings, t, lang, setLang, preview, news, reviews, products, categories, pages, portfolio, gallery, loc: loc0 } = useSite();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const theme = useTheme();
  const [consent, setC] = useState<Consent>(getConsent());
  // o'zbekcha kirill yozuvi (sozlamalarda yoqilgan bo'lsa) va shu sahifaning kirill varianti bormi
  const cyrOn = settings.cyrillic !== false && settings.languages.includes('uz');
  const cyrHere = cyrOn && isCyrRoute(loc.pathname);

  // kirill yozuvi o'chirilgan yoki bu sahifaning kirill varianti yo'q — lotin yozuvidagi sahifa ochiladi
  useEffect(() => {
    if (ready && CYR_MODE && !cyrHere) location.replace(loc.pathname + loc.search + loc.hash);
  }, [ready, cyrHere, loc.pathname, loc.search, loc.hash]);

  // har sahifa almashganda: menyuni yopish, hash bo'yicha scroll, tashrifni yozish
  useEffect(() => {
    setOpen(false);
    if (loc.hash) {
      const id = decodeURIComponent(loc.hash.slice(1));
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } else {
      window.scrollTo(0, 0);
    }
  }, [loc.pathname, loc.hash]);

  useEffect(() => {
    if (!ready || preview) return;
    setTrackingEnabled(settings.analytics.enabled);
    const m = loc.pathname.match(/^\/mahsulot\/([^/]+)/);
    trackPage((lang === 'ru' ? '/ru' : CYR_MODE ? '/uz-cyrl' : '') + loc.pathname, m ? findProduct(products, decodeURIComponent(m[1]))?.id : undefined, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname]);

  // Har bir sahifaning sarlavhasi, izohi va robots (qidiruv tizimlari va brauzer yorlig'i uchun).
  // Matnlar src/seo/meta.js dan — statik HTML (scripts/prerender.mjs) bilan bir xil.
  useEffect(() => {
    if (!ready) return;
    const ru = lang === 'ru';
    const site = settings.site_name || 'MARMAR';
    const parts = loc.pathname.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
    const [a = '', b] = parts;
    const page = (SEO_PAGES as Record<string, SeoPage>)[a];
    let m = page ? staticMeta(page, lang, a ? null : settings.seo) : { title: '', desc: '' };
    // ikkinchi qismi bo'ladigan yo'llar: /katalog/<toifa>, /mahsulot/<slug>, /maqolalar/<slug>, /yangiliklar/<id>
    let found = ROUTES.has(a) && parts.length <= 2 && (!b || ['katalog', 'mahsulot', 'maqolalar', 'yangiliklar'].includes(a));
    if (a === 'mahsulot') {
      const p = b ? findProduct(products, b) : undefined;
      found = !!p;
      if (p) m = productMeta(p, categories.find((c) => c.id === p.category_id), lang, site);
    } else if (([...INFO_SLUGS, ...REGION_SLUGS] as readonly string[]).includes(a) || (a === 'maqolalar' && b)) {
      const sp = pages.find((x) => x.slug === (b || a) && (a === 'maqolalar' ? x.kind === 'article' : x.kind !== 'article'));
      if (sp) m = sitePageMeta(sp, lang, site); else found = false;
    } else if (a === 'biz-haqimizda') {
      // admin "Sahifalar"dagi "biz-haqimizda" yozuvi bo'lsa — uning sarlavhasi va izohi (statik HTML bilan bir xil)
      const sp = pages.find((x) => x.slug === 'biz-haqimizda' && x.kind !== 'article');
      if (sp) m = sitePageMeta(sp, lang, site);
    } else if (a === 'katalog' && b) {
      const c = findCat(categories.filter((x) => products.some((p) => p.category_id === x.id)), b);
      if (c) m = categoryMeta(c, lang, site);
    }
    if (!found) m = { title: `${ru ? 'Страница не найдена' : 'Sahifa topilmadi'} — ${site}`, desc: '' };
    // bo'sh yoki xizmat sahifalari qidiruvga kirmaydi (statik HTML'dagi bilan bir xil qoida)
    const noindex = !found || a === 'kuzatish' || a === 'kabinet' || (a === 'sharhlar' && !reviews.count) || (a === 'yangiliklar' && !b && !news.length) || (a === 'portfolio' && !portfolio.length);
    const sc = (x: string) => (CYR_MODE ? cyr(x) : x);
    if (m.title) document.title = sc(m.title);
    setLangLinks(loc.pathname, lang, cyrOn);
    setRobots(noindex);
    const md = document.querySelector('meta[name="description"]');
    if (md && m.desc) md.setAttribute('content', sc(m.desc));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname, lang, cyrOn, settings.seo, products, categories, pages, reviews.count, news.length, portfolio.length]);

  // Cookie-oyna shriftlar yuklangach chiqadi: oldinroq chiqsa, shrift almashganda matni qayta joylashib
  // oyna siljiydi (CLS). Shrift umuman kelmasa — 4 soniyadan keyin baribir chiqadi.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const done = () => { if (alive) setFontsReady(true); };
    const tm = window.setTimeout(done, 4000);
    if (document.fonts?.ready) document.fonts.ready.then(done, done); else done();
    return () => { alive = false; window.clearTimeout(tm); };
  }, []);

  // Yandex Metrika (sarlavha yangilanishi uchun biroz kutib yuboriladi)
  useEffect(() => {
    if (!ready || preview || !settings.analytics.metrika_id) return;
    const tm = window.setTimeout(() => metrikaHit({ id: settings.analytics.metrika_id, webvisor: settings.analytics.webvisor, banner: settings.privacy.cookie_banner, consent }), 300);
    return () => window.clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname, loc.search, consent, settings.analytics.metrika_id]);

  // Google Analytics 4 / Tag Manager (takroriy hisobga qarshi qoidalar — src/lib/analytics.ts)
  useEffect(() => {
    if (!ready || preview || !(settings.analytics.ga4_id || settings.analytics.gtm_id)) return;
    const tm = window.setTimeout(() => googleHit({ ga4: settings.analytics.ga4_id, gtm: settings.analytics.gtm_id, banner: settings.privacy.cookie_banner, consent }), 300);
    return () => window.clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname, loc.search, consent, settings.analytics.ga4_id, settings.analytics.gtm_id]);

  // qo'ng'iroq va Telegram havolalarini bosish — konversiya hodisasi (analitika yuklanmagan bo'lsa hech narsa yubormaydi)
  useEffect(() => { if (!preview) installClickTracking(); }, [preview]);

  useEffect(() => {
    const m = document.querySelector('meta[name="theme-color"]');
    // ommaviy sayt: kunduzi och tosh rangi (ilova o'zining DAY_BAR/DAY_BG ranglarini saqlaydi)
    if (m) m.setAttribute('content', theme.dark ? DARK_BG : SITE_DAY_BG);
    document.body.style.background = theme.dark ? DARK_BG : SITE_DAY_BG;
  }, [theme.dark]);

  if (!ready) {
    // yuklanish paytida faqat tinch fon (manzara yo'q)
    return <div className="nat site min-h-screen" data-season={SEASON}><div className="n-backdrop" aria-hidden="true" /></div>;
  }

  if (error === 'NOT_CONFIGURED') {
    return (
      <div className="nat grid min-h-screen place-items-center p-6 text-center" data-season={SEASON}>
        <div><h1 className="section-title">MARMAR</h1><p className="mt-3 text-sm">Sayt sozlanmagan: VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY kiritilishi kerak.</p></div>
      </div>
    );
  }

  if (settings.maintenance && !preview) {
    return (
      <div className="nat min-h-screen" data-season={SEASON}>
        <Landscape season={SEASON} className="h-[50vh]" />
        <div className="mx-auto max-w-md p-6 text-center">
          {settings.logo ? <img src={settings.logo} alt={settings.site_name} className="mx-auto mb-6 h-16 object-contain" /> : <div className="section-title">{settings.site_name}</div>}
          <p className="n-muted mt-4">{lang === 'ru' ? settings.maintenance_ru : settings.maintenance_uz}</p>
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="btn-gold mt-8"><Phone size={16} />{settings.phones[0]}</a>}
        </div>
      </div>
    );
  }

  // at: qaysi ekran kengligidan yuqori menyuda ko'rinadi; torroq ekranda "☰" menyuda
  // Yuqori menyu (tasdiqlangan maket): Katalog, Xizmatlar, Portfolio, Narx va to'lov, Maqolalar, Aloqa.
  // Sahifasi/ma'lumoti yo'q band menyuda turmaydi; qolgan sahifalar "☰" menyuda va futerda.
  const hasPage = (slug: string) => pages.some((p) => p.slug === slug && p.kind !== 'article');
  const hasArticles = pages.some((p) => p.kind === 'article');
  const nav = [
    { to: '/katalog', label: t('nav.catalog') },
    hasPage('xizmatlar') && { to: '/xizmatlar', label: t('nav.services') },
    portfolio.length > 0 ? { to: '/portfolio', label: t('nav.portfolio') } : gallery.length > 0 && { to: '/#gallery', label: t('nav.gallery') },
    hasPage('shartlar') && { to: '/shartlar', label: t('nav.terms'), at: 'xl' },
    hasArticles && { to: '/maqolalar', label: t('nav.articles'), at: 'xl' },
    { to: '/aloqa', label: t('nav.contact') },
  ].filter(Boolean) as { to: string; label: string; at?: 'xl' | '2xl' }[];
  // admin paneldagi "Sahifalar"dan: Xizmatlar, Uzoqdan buyurtma, Shartlar, ... va Maqolalar
  const infoLinks = [
    ...INFO_SLUGS.map((s) => pages.find((p) => p.slug === s)).filter((p) => !!p).map((p) => ({ to: `/${p!.slug}`, label: loc0(p!, 'title') })),
    ...(pages.some((p) => p.kind === 'article') ? [{ to: '/maqolalar', label: lang === 'ru' ? 'Статьи' : 'Maqolalar' }] : []),
  ];
  // hududiy sahifalar (Jizzax, Jizzax viloyati, Do'stlik) — bazada sahifasi bo'lsagina futerda chiqadi
  const regionLinks = REGION_SLUGS.map((s) => pages.find((p) => p.slug === s && p.kind !== 'article')).filter((p) => !!p).map((p) => ({ to: `/${p!.slug}`, label: loc0(p!, 'title') }));
  const inNav = new Set(nav.map((n) => n.to));
  const more = [
    settings.calc.enabled && { to: '/kalkulyator', label: t('nav.calc') },
    { to: '/konstruktor', label: t('nav.constructor') },
    settings.sill.enabled && { to: '/padakolnik', label: t('nav.sill') },
    ...infoLinks.filter((l) => !inNav.has(l.to)),
    news.length > 0 && { to: '/yangiliklar', label: t('nav.news') },
    { to: '/sharhlar', label: t('nav.reviews') },
    { to: '/kuzatish', label: t('nav.track') },
    { to: '/biz-haqimizda', label: t('nav.about') },
    // SMS kabinet faqat admin Sozlamalarda yoqilganda menyuda ko'rinadi
    settings.sms_login && { to: '/kabinet', label: t('nav.account') },
  ].filter(Boolean) as { to: string; label: string }[];
  const phone = settings.phones[0];
  const showBanner = fontsReady && settings.privacy.cookie_banner && (settings.analytics.enabled || !!settings.analytics.metrika_id || !!settings.analytics.ga4_id || !!settings.analytics.gtm_id) && consent === 'unset';

  return (
    <div className="nat site min-h-screen" data-season={SEASON}>
      <div className="n-backdrop" aria-hidden="true" />
      {preview && (
        <div className="sticky top-0 z-[60] flex items-center justify-center gap-2 bg-amber-400 px-3 py-1.5 text-xs font-semibold text-black">
          <Eye size={14} /> Preview rejimi — e'lon qilinmagan o'zgarishlar ko'rsatilmoqda
          <a href="?preview=0" className="ml-2 underline">Chiqish</a>
        </div>
      )}

      <header className="n-header border-b border-[color:var(--line)]" style={preview ? { top: 28 } : undefined}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:h-20">
          <Link to="/" className="flex items-center gap-3">
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-9 w-auto object-contain md:h-11" />
              : <span className="n-serif text-[24px] font-semibold tracking-[0.14em] text-[color:var(--ink)] md:text-[28px]">{settings.site_name}</span>}
          </Link>

          <nav className="hidden items-center gap-5 lg:flex xl:gap-7">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className={cls('whitespace-nowrap text-[15px] font-semibold text-[color:var(--ink2)] transition hover:text-[color:var(--acc)]', n.at === 'xl' && 'hidden xl:inline', n.at === '2xl' && 'hidden 2xl:inline')}>{n.label}</NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {(settings.languages.length > 1 || cyrHere) && (
              // data-latn: tugmalar yozuvi kirill sahifada ham o'zgarmaydi (src/lib/cyrDom.ts)
              <div data-latn className="flex rounded-[14px] border border-white/80 bg-white/55 p-1 text-xs font-bold shadow-[inset_0_1px_0_#fff]">
                {[
                  ...settings.languages.filter((l) => l === 'uz').map((l) => ({ k: 'uz', label: "O'z", title: 'Oʻzbekcha (lotin)', on: lang === l && !CYR_MODE, go: () => setLang(l) })),
                  ...(cyrHere ? [{ k: 'cyrl', label: 'Ўз', title: 'Ўзбекча (кирилл)', on: CYR_MODE, go: () => goCyr(loc.pathname) }] : []),
                  ...settings.languages.filter((l) => l === 'ru').map((l) => ({ k: 'ru', label: 'Ру', title: 'Русский', on: lang === l, go: () => setLang(l) })),
                ].map((b) => (
                  <button key={b.k} onClick={b.on ? undefined : b.go} title={b.title} lang={b.k === 'cyrl' ? 'uz-Cyrl' : b.k} aria-current={b.on ? 'true' : undefined}
                    className={cls('rounded-[10px] py-1.5 transition', cyrHere ? 'px-2 sm:px-2.5' : 'px-2.5', b.on ? 'bg-[color:var(--ink)] text-white' : 'text-[color:var(--ink2)]')}>
                    {b.label}
                  </button>
                ))}
              </div>
            )}
            {phone && <a href={phoneHref(phone)} className="hidden items-center gap-2 whitespace-nowrap text-[15px] font-bold text-[color:var(--ink)] hover:text-[color:var(--acc)] md:flex lg:hidden 2xl:flex"><Phone size={16} className="n-acc" />{phone}</a>}
            {phone && <span className="hidden lg:block 2xl:hidden"><a href={phoneHref(phone)} className="n-icon-btn" aria-label={t('btn.call')} title={phone}><Phone size={18} className="n-acc" /></a></span>}
            <Link to="/buyurtma" className="btn-gold hidden whitespace-nowrap !px-5 !py-2.5 sm:inline-flex">{t('nav.order')}</Link>
            <button onClick={theme.toggle} className="n-icon-btn" aria-label={lang === 'ru' ? 'Ночной режим' : 'Tungi rejim'} title={lang === 'ru' ? (theme.dark ? 'Дневной режим' : 'Ночной режим') : (theme.dark ? 'Kunduzgi rejim' : 'Tungi rejim')}>{theme.dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button onClick={() => setOpen(true)} className="n-icon-btn" aria-label="Menu"><Menu size={20} /></button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[color:var(--bg)]">
          <div className="p-6 pt-5">
          <div className="flex items-center justify-between">
            <span className="n-serif text-[26px] font-semibold tracking-[0.14em]">{settings.site_name}</span>
            <button onClick={() => setOpen(false)} className="n-icon-btn" aria-label="Yopish"><X size={20} /></button>
          </div>
          <nav className="mt-10 flex flex-col gap-1">
            {nav.map((n) => <Link key={n.to} to={n.to} className="n-serif border-b border-[color:var(--line)] py-3.5 text-[26px] font-semibold">{n.label}</Link>)}
            {more.map((n) => <Link key={n.to} to={n.to} className="n-serif border-b border-[color:var(--line)] py-3.5 text-[26px] font-semibold">{n.label}</Link>)}
          </nav>
          <Link to="/buyurtma" className="btn-gold mt-8 w-full">{t('nav.order')}</Link>
          {phone && <a href={phoneHref(phone)} className="btn-ghost mt-3 w-full"><Phone size={16} />{phone}</a>}
          </div>
        </div>
      )}

      <main key={loc.pathname} className="n-page"><Outlet /></main>

      {/* futer ustida naqsh tasmasi (ranglari: site-theme.css — grafit + oltin; bosh sahifada yakuniy to'q blokka yopishadi) */}
      <div className={cls('naqsh-tasma', !['/', '/aloqa'].includes(loc.pathname) && 'mt-10')} aria-hidden="true" />
      <footer id="footer" className="bg-[#22303a] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
          <div>
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-12 w-auto object-contain" />
              : <div className="n-serif text-[30px] font-semibold tracking-[0.14em] text-white">{settings.site_name}</div>}
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">{lang === 'ru' ? settings.seo.desc_ru : settings.seo.desc_uz}</p>
            <div className="mt-6 flex gap-3">
              {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:border-white/40 hover:text-white" aria-label="Telegram"><Send size={17} /></a>}
              {settings.instagram && <a href={instagramHref(settings.instagram)} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/80 hover:border-white/40 hover:text-white" aria-label="Instagram"><Instagram size={17} /></a>}
            </div>
          </div>
          <div className="space-y-4 text-sm">
            {settings.phones.length > 0 && (
              <div><div className="label !text-white/55">{t('footer.phone')}</div>{settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="block text-base font-semibold text-white hover:text-white/80">{p}</a>)}</div>
            )}
            {(lang === 'ru' ? settings.hours_ru : settings.hours_uz) && (
              <div><div className="label !text-white/55">{t('footer.hours')}</div><div className="whitespace-pre-line text-white/80">{lang === 'ru' ? settings.hours_ru : settings.hours_uz}</div></div>
            )}
            {regionLinks.length > 0 && (
              <div><div className="label !text-white/55">{t('footer.regions')}</div>{regionLinks.map((l) => <Link key={l.to} to={l.to} className="block font-semibold text-white/80 hover:text-white">{l.label}</Link>)}</div>
            )}
          </div>
          <div className="space-y-4 text-sm">
            {settings.branches.some((b) => b.name_uz) ? settings.branches.filter((b) => b.name_uz).map((b) => (
              <div key={b.id}>
                <div className="label !text-white/55">{lang === 'ru' ? b.name_ru || b.name_uz : b.name_uz}</div>
                <div className="text-white/80">{lang === 'ru' ? b.address_ru || b.address_uz : b.address_uz}</div>
                {mapHref(b, lang) && <a href={mapHref(b, lang)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 font-semibold text-white hover:text-white/80"><MapPin size={14} />{t('footer.map')}</a>}
              </div>
            )) : (lang === 'ru' ? settings.address_ru : settings.address_uz) && (
              <div><div className="label !text-white/55">{t('footer.address')}</div><div className="text-white/80">{lang === 'ru' ? settings.address_ru : settings.address_uz}</div></div>
            )}
            {settings.map_link && !settings.branches.some((b) => b.name_uz) && <a href={settings.map_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-white hover:text-white/80"><MapPin size={16} />{t('footer.map')}</a>}
            <div className="flex flex-col gap-2 pt-2">
              {[...(portfolio.length ? [{ to: '/portfolio', label: t('nav.portfolio') }] : []), { to: '/konstruktor', label: t('nav.constructor') }, { to: '/padakolnik', label: t('nav.sill') }, ...infoLinks, { to: '/kuzatish', label: t('nav.track') }, { to: '/sharhlar', label: t('nav.reviews') }, { to: '/yangiliklar', label: t('nav.news') }, { to: '/biz-haqimizda', label: t('nav.about') }, { to: '/aloqa', label: t('nav.contact') }].map((l) => (
                <Link key={l.to} to={l.to} className="font-semibold text-white/80 hover:text-white">{l.label}</Link>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-white/5">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 pb-40 text-xs text-white/40 sm:flex-row sm:px-6 sm:pb-5">
            <span>© {new Date().getFullYear()} {settings.site_name}. {t('footer.rights')}</span>
            <Link to="/maxfiylik" className="hover:text-white/70">{t('footer.privacy')}</Link>
          </div>
        </div>
      </footer>

      {/* telefonda pastki tezkor panel: Qo'ng'iroq | Telegram | Buyurtma (buyurtma sahifasida — faqat birinchi ikkisi).
          Futerning pastki chizig'ida (pb-40) panel uchun joy qoldirilgan — kontentni yopmaydi. */}
      <nav className="m-bar" aria-label={lang === 'ru' ? 'Быстрая связь' : 'Tezkor aloqa'}>
        {phone && <a href={phoneHref(phone)} className="o"><Phone size={16} />{t('bar.call')}</a>}
        {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="o"><Send size={16} />{t('bar.tg')}</a>}
        {loc.pathname !== '/buyurtma' && <Link to="/buyurtma" className="p">{t('bar.order')}</Link>}
      </nav>

      {showBanner && (
        <div className="n-card fixed inset-x-3 bottom-24 z-50 mx-auto max-w-lg p-4 sm:bottom-4">
          {/* gaplar alohida blok: bitta katta matn bloki sekin sahifalarda LCP elementi bo'lib qolmasin (ko'rinish o'zgarmaydi) */}
          <p className="n-muted text-sm">
            {t('cookie.text').replace(/([.!?])\s+/g, '$1\n').split('\n').map((x, i, a) => (
              <span key={i} className="block">{x}{i === a.length - 1 && <> <Link to="/maxfiylik" className="n-acc underline">{t('footer.privacy')}</Link></>}</span>
            ))}
          </p>
          <div className="mt-3 flex gap-2">
            <button className="btn-gold flex-1 !py-2" onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
            <button className="btn-ghost flex-1 !py-2" onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
