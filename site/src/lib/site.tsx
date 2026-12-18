import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import { DEFAULT_TEXTS } from './texts';
import {
  DEFAULT_CALC, DEFAULT_SETTINGS, DEFAULT_SILL, type CalcSettings, type SillSettings, type Category, type Lang, type LocalizedBlock, type Media, type News,
  type PortfolioItem, type Product, type ReviewsPublic, type Section, type SiteSettings, type SiteText, type SitePage,
} from './types';
import { CYR_MODE, isRuPath, langUrl } from './langUrl';
import { BOOT_QUERIES } from './bootQueries.js';

interface SiteCtx {
  ready: boolean;
  error: string;
  settings: SiteSettings;
  sections: Section[];          // e'lon qilingan (yoki preview'da qoralama), tartiblangan, faqat yoqilgan
  categories: Category[];
  products: Product[];
  gallery: Media[];
  news: News[];
  reviews: ReviewsPublic;
  pages: SitePage[];
  portfolio: PortfolioItem[];
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  block: (s: Section | undefined) => LocalizedBlock;
  loc: <T extends object>(o: T, field: string) => string;
  preview: boolean;
  reload: () => void;
}

const Ctx = createContext<SiteCtx | null>(null);

const EMPTY_REVIEWS: ReviewsPublic = { count: 0, avg: null, items: [] };

interface CacheData {
  settings: unknown;
  sections: Section[];
  texts: SiteText[];
  categories: Category[];
  products: Product[];
  gallery: Media[];
  news: News[];
  reviews: ReviewsPublic;
  pages?: SitePage[];
  portfolio?: PortfolioItem[];
}
const CACHE_V = 3;
function readCache(scope: string): CacheData | null {
  try {
    const raw = localStorage.getItem(`marmar_cache_${scope}`);
    if (!raw) return null;
    const c = JSON.parse(raw) as { v: number; t: number; d: CacheData };
    if (c.v !== CACHE_V || Date.now() - c.t > 14 * 864e5) return null;
    return c.d;
  } catch { return null; }
}
function writeCache(scope: string, d: CacheData) {
  try { localStorage.setItem(`marmar_cache_${scope}`, JSON.stringify({ v: CACHE_V, t: Date.now(), d })); } catch { /* joy yo'q */ }
}
/** brauzerda shu sayt ma'lumotining saqlangan nusxasi bormi (src/main.tsx uchun) */
export const hasSiteCache = (scope: 'site' | 'app' = 'site') => supabaseConfigured && !readPreviewFlag() && !!readCache(scope);

interface Loaded { d: CacheData; err: string }
type Res = { data: unknown; error: { message: string } | null };
/** Barcha ommaviy ma'lumot bitta to'plamda (pv — admin preview: qoralamalar bilan).
 *  So'rovlar src/lib/bootQueries.js dagi ro'yxat bilan bir xil bo'lishi shart. */
async function loadAll(pv: boolean): Promise<Loaded> {
  const res = await Promise.all([
    supabase.from('site_settings').select('value,draft').eq('key', 'main').maybeSingle(),
    supabase.from('site_sections').select('*').order('sort'),
    supabase.from('site_texts').select('*'),
    supabase.from('site_categories').select('*').eq('visible', true).order('sort'),
    supabase.from('site_products').select('*').eq('visible', true).order('sort').order('created_at', { ascending: false }),
    supabase.from('site_media').select('*').eq('in_gallery', true).order('sort').order('created_at', { ascending: false }),
    supabase.from('site_news').select('*').eq('published', true).order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(30),
    supabase.rpc('site_reviews_public', { p_limit: 40 }),
    supabase.from('site_pages').select('*').eq('visible', true).order('sort').order('created_at', { ascending: false }),
    supabase.from('site_portfolio').select('*').eq('visible', true).order('sort').order('created_at', { ascending: false }),
  ]);
  return toLoaded(res as Res[], pv);
}
function toLoaded([st, sec, tx, cat, pr, gal, nw, rv, pgs, pf]: Res[], pv: boolean): Loaded {
  const firstErr = [st, sec, tx, cat, pr, gal].find((r) => r.error)?.error;
  const set = st.data as { value: unknown; draft: unknown } | null;
  return {
    err: firstErr ? firstErr.message : '',
    d: {
      settings: set ? ((pv && set.draft) || set.value) : null,
      sections: (sec.data as Section[]) || [],
      texts: (tx.data as SiteText[]) || [],
      categories: (cat.data as Category[]) || [],
      products: (pr.data as Product[]) || [],
      gallery: (gal.data as Media[]) || [],
      // yangi jadvallar hali bo'lmasa ham sayt ishlayveradi
      news: nw.error ? [] : ((nw.data as News[]) || []),
      reviews: rv.error ? EMPTY_REVIEWS : ((rv.data as ReviewsPublic) || EMPTY_REVIEWS),
      pages: pgs.error ? [] : ((pgs.data as SitePage[]) || []),
      portfolio: !pf || pf.error ? [] : ((pf.data as PortfolioItem[]) || []),
    },
  };
}
/** index.html dagi skript sahifa ochilishi bilan yuborgan so'rovlar (src/lib/bootQueries.js) — bir marta ishlatiladi */
declare global { interface Window { __SB?: Record<string, Promise<Res>> } }
async function loadBoot(sb: Record<string, Promise<Res>>): Promise<Loaded> {
  const res = await Promise.all(BOOT_QUERIES.map(([k]) => sb[k] || Promise.resolve<Res>({ data: null, error: { message: `boot: ${k}` } })));
  // site_settings: REST ro'yxat qaytaradi, maybeSingle() kabi birinchi qatorni olamiz
  const st = res[0];
  if (Array.isArray(st.data)) st.data = st.data[0] ?? null;
  return toLoaded(res, false);
}

/**
 * Sahifa ochilishi bilan (React chizilmasdan oldin) ma'lumotni so'rab qo'yish — src/main.tsx chaqiradi.
 * Natijasi SiteProvider'ning birinchi holati bo'ladi: bo'sh ekran ko'rinmaydi.
 */
let boot: { scope: string; p: Promise<Loaded>; done?: Loaded } | null = null;
export function prefetchSite(scope: 'site' | 'app' = 'site'): Promise<unknown> {
  if (!supabaseConfigured || readPreviewFlag()) return Promise.resolve();
  if (!boot || boot.scope !== scope) {
    const sb = scope === 'site' ? window.__SB : undefined;
    delete window.__SB;
    const b: NonNullable<typeof boot> = { scope, p: (sb ? loadBoot(sb) : loadAll(false)).catch((e) => ({ d: null as unknown as CacheData, err: String(e?.message || e) })) };
    b.p.then((r) => { b.done = r; });
    boot = b;
  }
  return boot.p;
}
/** tayyor turgan birinchi ma'lumot: oldindan so'ralgani yoki brauzerdagi nusxa */
function initialData(scope: string): CacheData | null {
  if (!supabaseConfigured || readPreviewFlag()) return null;
  if (boot && boot.scope === scope && boot.done && !boot.done.err && boot.done.d) return boot.done.d;
  return readCache(scope);
}

const normProducts = (list?: Product[] | null): Product[] => (list || []).map((p) => ({ ...p, images: Array.isArray(p.images) ? p.images : [] }));
const normPortfolio = (list?: PortfolioItem[] | null): PortfolioItem[] => (list || []).map((x) => ({ ...x, images: Array.isArray(x.images) ? x.images.filter((u) => typeof u === 'string' && u) : [] }));
const normReviews = (r?: ReviewsPublic | null): ReviewsPublic => (r && Array.isArray(r.items) ? r : EMPTY_REVIEWS);

const coord = (x: unknown): number | null => (x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));

export function mergeSettings(v: Partial<SiteSettings> | null | undefined): SiteSettings {
  const s = { ...DEFAULT_SETTINGS, ...(v || {}) } as SiteSettings;
  s.seo = { ...DEFAULT_SETTINGS.seo, ...(v?.seo || {}) };
  s.analytics = { ...DEFAULT_SETTINGS.analytics, ...(v?.analytics || {}) };
  s.notifications = { ...DEFAULT_SETTINGS.notifications, ...(v?.notifications || {}) };
  s.privacy = { ...DEFAULT_SETTINGS.privacy, ...(v?.privacy || {}) };
  if (!Array.isArray(s.phones)) s.phones = [];
  if (!Array.isArray(s.languages) || !s.languages.length) s.languages = ['uz', 'ru'];
  const c = (v?.calc || {}) as Partial<CalcSettings>;
  s.calc = { ...DEFAULT_CALC, ...c, extras: Array.isArray(c.extras) ? c.extras : DEFAULT_CALC.extras };
  const sl = (v?.sill || {}) as Partial<SillSettings>;
  s.sill = {
    ...DEFAULT_SILL, ...sl,
    widths: Array.isArray(sl.widths) && sl.widths.length ? sl.widths.map(Number).filter((n) => n > 0) : DEFAULT_SILL.widths,
    stones: Array.isArray(sl.stones) ? sl.stones.map((x) => ({ ...x, colors: Array.isArray(x.colors) ? x.colors : [], prices: Array.isArray(x.prices) ? x.prices.map(Number) : [] })) : DEFAULT_SILL.stones,
    edges: Array.isArray(sl.edges) ? sl.edges : DEFAULT_SILL.edges,
  };
  s.branches = Array.isArray(v?.branches)
    ? v!.branches.filter((b) => b && b.id).map((b) => ({
      id: String(b.id), name_uz: b.name_uz || '', name_ru: b.name_ru || '', address_uz: b.address_uz || '', address_ru: b.address_ru || '',
      phone: b.phone || '', hours_uz: b.hours_uz || '', hours_ru: b.hours_ru || '', map_link: b.map_link || '',
      lat: coord(b.lat), lng: coord(b.lng),
    }))
    : [];
  return s;
}

function readPreviewFlag(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('preview') === '1') sessionStorage.setItem('marmar_preview', '1');
    if (q.get('preview') === '0') sessionStorage.removeItem('marmar_preview');
    return sessionStorage.getItem('marmar_preview') === '1';
  } catch { return false; }
}

/** scope="site" — ommaviy sayt bo'limlari; scope="app" — mobil ilova bo'limlari (kalit "app_" bilan) */
export function SiteProvider({ children, scope = 'site' }: { children: ReactNode; scope?: 'site' | 'app' }) {
  // birinchi chizishdayoq tayyor ma'lumot (bo'lsa) — oraliq bo'sh ekransiz
  const [init] = useState(() => initialData(scope));
  const [ready, setReady] = useState(!!init);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<SiteSettings>(() => (init ? mergeSettings(init.settings as Partial<SiteSettings> | null) : DEFAULT_SETTINGS));
  const [rawSections, setRawSections] = useState<Section[]>(() => init?.sections || []);
  const [texts, setTexts] = useState<SiteText[]>(() => init?.texts || []);
  const [categories, setCategories] = useState<Category[]>(() => init?.categories || []);
  const [products, setProducts] = useState<Product[]>(() => normProducts(init?.products));
  const [gallery, setGallery] = useState<Media[]>(() => init?.gallery || []);
  const [news, setNews] = useState<News[]>(() => init?.news || []);
  const [reviews, setReviews] = useState<ReviewsPublic>(() => normReviews(init?.reviews));
  const [pages, setPages] = useState<SitePage[]>(() => init?.pages || []);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(() => normPortfolio(init?.portfolio));
  const [preview, setPreview] = useState(false);
  const [tick, setTick] = useState(0);
  const lastLoad = useRef(0);
  const [lang, setLangState] = useState<Lang>(() => {
    // ommaviy saytda til manzildan olinadi (/ru/... — ruscha)
    if (scope === 'site' && !location.pathname.startsWith('/admin')) return isRuPath() ? 'ru' : 'uz';
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'ru' || q === 'uz') return q;
      const v = localStorage.getItem('marmar_lang');
      return v === 'ru' ? 'ru' : 'uz';
    } catch { return 'uz'; }
  });

  const setLang = useCallback((l: Lang) => {
    try { localStorage.setItem('marmar_lang', l); } catch { /* */ }
    // ommaviy sayt: boshqa tildagi manzilga o'tamiz (/katalog <-> /ru/katalog; kirill sahifadan — lotin yoki ruscha manzilga)
    if (scope === 'site' && !location.pathname.startsWith('/admin') && ((l === 'ru') !== isRuPath() || CYR_MODE)) { location.assign(langUrl(l)); return; }
    setLangState(l);
  }, [scope]);

  const apply = useCallback((d: CacheData, pv: boolean) => {
    const merged = mergeSettings(d.settings as Partial<SiteSettings> | null);
    setSettings(merged);
    setRawSections(d.sections || []);
    setTexts(d.texts || []);
    setCategories(d.categories || []);
    setProducts(normProducts(d.products));
    setGallery(d.gallery || []);
    setNews(d.news || []);
    setReviews(normReviews(d.reviews));
    setPages(d.pages || []);
    setPortfolio(normPortfolio(d.portfolio));
    setPreview(pv);
    // tanlangan til sozlamalarda yo'q bo'lsa — standart tilga o'tamiz
    setLangState((cur) => (merged.languages.includes(cur) ? cur : merged.default_lang));
  }, []);

  // Oxirgi saqlangan nusxa (yoki oldindan so'ralgan ma'lumot) birinchi chizishdayoq ko'rsatiladi (yuqorida, init),
  // keyin bazadan yangilanadi.
  useEffect(() => {
    if (!supabaseConfigured) { setError('NOT_CONFIGURED'); setReady(true); return; }
    let alive = true;
    lastLoad.current = Date.now();
    (async () => {
      // preview faqat admin uchun
      let pv = false;
      if (readPreviewFlag()) {
        const { data: s } = await supabase.auth.getSession();
        if (s.session) {
          const { data: role } = await supabase.rpc('site_role');
          pv = Boolean(role);
        }
      }
      // sahifa ochilishida oldindan so'ralgan ma'lumot (src/main.tsx) — qayta so'ramaymiz
      const pre = !pv && boot && boot.scope === scope ? boot.p : null;
      boot = null;
      const r = (pre && (await pre)) || null;
      // oldindan so'ralgani xato bilan tugagan bo'lsa — yana bir marta so'raymiz
      const { d, err } = r && r.d && !r.err ? r : await loadAll(pv);
      if (!alive) return;
      setError(err);
      if (d !== init) apply(d, pv);
      if (!pv && !err) writeCache(scope, d);
      setReady(true);
    })().catch((e) => { if (alive) { setError(String(e?.message || e)); setReady(true); } });
    return () => { alive = false; };
  }, [tick, scope, apply]);

  // Admin boshqa oynada saqlasa — saytga qaytganda yangilanadi (ko'pi bilan daqiqada bir marta)
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad.current > 60_000) setTick((x) => x + 1);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const sections = useMemo(() => {
    const eff = rawSections.map((s) => preview
      ? { ...s, content: s.draft ?? s.content, sort: s.draft_sort ?? s.sort, enabled: s.draft_enabled ?? s.enabled }
      : s);
    return eff
      .filter((s) => s.enabled && (scope === 'app' ? s.key.startsWith('app_') : !s.key.startsWith('app_')))
      .sort((a, b) => a.sort - b.sort);
  }, [rawSections, preview, scope]);

  const textMap = useMemo(() => {
    const m: Record<string, { uz: string; ru: string }> = {};
    for (const [k, v] of Object.entries(DEFAULT_TEXTS)) m[k] = { uz: v.uz, ru: v.ru };
    for (const r of texts) {
      const uz = preview ? (r.uz_draft ?? r.uz) : r.uz;
      const ru = preview ? (r.ru_draft ?? r.ru) : r.ru;
      m[r.key] = { uz: uz || m[r.key]?.uz || '', ru: ru || m[r.key]?.ru || '' };
    }
    return m;
  }, [texts, preview]);

  const t = useCallback((key: string) => {
    const v = textMap[key];
    if (!v) return key;
    return v[lang] || v.uz || '';
  }, [textMap, lang]);

  const block = useCallback((s: Section | undefined): LocalizedBlock => {
    if (!s) return {};
    const c = s.content || {};
    const main = (c[lang] || {}) as LocalizedBlock;
    const fb = (c.uz || {}) as LocalizedBlock;
    return {
      title: main.title || fb.title,
      subtitle: main.subtitle || fb.subtitle,
      body: main.body || fb.body,
      btn1: main.btn1 || fb.btn1,
      btn2: main.btn2 || fb.btn2,
      steps: main.steps?.length ? main.steps : fb.steps,
      quote: main.quote || fb.quote,
      quote_author: main.quote_author || fb.quote_author,
      tagline: main.tagline || fb.tagline,
    };
  }, [lang]);

  const loc = useCallback(<T extends object>(o: T, field: string): string => {
    const r = o as Record<string, unknown>;
    return String(r[`${field}_${lang}`] || r[`${field}_uz`] || '');
  }, [lang]);

  // SEO, favicon va til atributi
  useEffect(() => {
    document.documentElement.lang = scope === 'site' && CYR_MODE && lang === 'uz' ? 'uz-Cyrl' : lang;
    const title = lang === 'ru' ? settings.seo.title_ru : settings.seo.title_uz;
    const desc = lang === 'ru' ? settings.seo.desc_ru : settings.seo.desc_uz;
    // sayt sahifalarining sarlavhasini PublicLayout o'zi qo'yadi (har sahifaga alohida)
    if (scope === 'app' && title && !location.pathname.includes('/admin')) document.title = settings.site_name || title;
    const md = document.querySelector('meta[name="description"]');
    if (scope === 'app' && md && desc) md.setAttribute('content', desc);
    if (settings.favicon) {
      const l = document.querySelector('link[rel="icon"]');
      if (l) l.setAttribute('href', settings.favicon);
    }
  }, [lang, settings, scope]);

  const value: SiteCtx = {
    ready, error, settings, sections, categories, products, gallery, news, reviews, pages, portfolio, lang, setLang, t, block, loc, preview,
    reload: () => setTick((x) => x + 1),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSite(): SiteCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('SiteProvider missing');
  return c;
}
