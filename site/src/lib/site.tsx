import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase, supabaseConfigured } from './supabase';
import { DEFAULT_TEXTS } from './texts';
import {
  DEFAULT_SETTINGS, type Category, type Lang, type LocalizedBlock, type Media, type Product, type Section,
  type SiteSettings, type SiteText,
} from './types';

interface SiteCtx {
  ready: boolean;
  error: string;
  settings: SiteSettings;
  sections: Section[];          // e'lon qilingan (yoki preview'da qoralama), tartiblangan, faqat yoqilgan
  categories: Category[];
  products: Product[];
  gallery: Media[];
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  block: (s: Section | undefined) => LocalizedBlock;
  loc: <T extends object>(o: T, field: string) => string;
  preview: boolean;
  reload: () => void;
}

const Ctx = createContext<SiteCtx | null>(null);

export function mergeSettings(v: Partial<SiteSettings> | null | undefined): SiteSettings {
  const s = { ...DEFAULT_SETTINGS, ...(v || {}) } as SiteSettings;
  s.seo = { ...DEFAULT_SETTINGS.seo, ...(v?.seo || {}) };
  s.analytics = { ...DEFAULT_SETTINGS.analytics, ...(v?.analytics || {}) };
  s.notifications = { ...DEFAULT_SETTINGS.notifications, ...(v?.notifications || {}) };
  s.privacy = { ...DEFAULT_SETTINGS.privacy, ...(v?.privacy || {}) };
  if (!Array.isArray(s.phones)) s.phones = [];
  if (!Array.isArray(s.languages) || !s.languages.length) s.languages = ['uz', 'ru'];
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
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [rawSections, setRawSections] = useState<Section[]>([]);
  const [texts, setTexts] = useState<SiteText[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [gallery, setGallery] = useState<Media[]>([]);
  const [preview, setPreview] = useState(false);
  const [tick, setTick] = useState(0);
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q === 'ru' || q === 'uz') return q;
      const v = localStorage.getItem('marmar_lang');
      return v === 'ru' ? 'ru' : 'uz';
    } catch { return 'uz'; }
  });

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('marmar_lang', l); } catch { /* */ }
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) { setError('NOT_CONFIGURED'); setReady(true); return; }
    let alive = true;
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
      const [st, sec, tx, cat, pr, gal] = await Promise.all([
        supabase.from('site_settings').select('value,draft').eq('key', 'main').maybeSingle(),
        supabase.from('site_sections').select('*').order('sort'),
        supabase.from('site_texts').select('*'),
        supabase.from('site_categories').select('*').eq('visible', true).order('sort'),
        supabase.from('site_products').select('*').eq('visible', true).order('sort').order('created_at', { ascending: false }),
        supabase.from('site_media').select('*').eq('in_gallery', true).order('sort').order('created_at', { ascending: false }),
      ]);
      if (!alive) return;
      const firstErr = [st, sec, tx, cat, pr, gal].find((r) => r.error)?.error;
      if (firstErr) setError(firstErr.message);
      const sv = st.data ? ((pv && st.data.draft) || st.data.value) : null;
      const merged = mergeSettings(sv as Partial<SiteSettings> | null);
      setSettings(merged);
      setRawSections((sec.data as Section[]) || []);
      setTexts((tx.data as SiteText[]) || []);
      setCategories((cat.data as Category[]) || []);
      setProducts(((pr.data as Product[]) || []).map((p) => ({ ...p, images: Array.isArray(p.images) ? p.images : [] })));
      setGallery((gal.data as Media[]) || []);
      setPreview(pv);
      // tanlangan til sozlamalarda yo'q bo'lsa — standart tilga o'tamiz
      setLangState((cur) => (merged.languages.includes(cur) ? cur : merged.default_lang));
      setReady(true);
    })().catch((e) => { if (alive) { setError(String(e?.message || e)); setReady(true); } });
    return () => { alive = false; };
  }, [tick]);

  // Admin boshqa oynada saqlasa — saytga qaytganda yangilanadi
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'visible') setTick((x) => x + 1); };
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
    };
  }, [lang]);

  const loc = useCallback(<T extends object>(o: T, field: string): string => {
    const r = o as Record<string, unknown>;
    return String(r[`${field}_${lang}`] || r[`${field}_uz`] || '');
  }, [lang]);

  // SEO, favicon va til atributi
  useEffect(() => {
    document.documentElement.lang = lang;
    const title = lang === 'ru' ? settings.seo.title_ru : settings.seo.title_uz;
    const desc = lang === 'ru' ? settings.seo.desc_ru : settings.seo.desc_uz;
    if (title && !location.pathname.includes('/admin')) document.title = scope === 'app' ? settings.site_name || title : title;
    const md = document.querySelector('meta[name="description"]');
    if (md && desc) md.setAttribute('content', desc);
    if (settings.favicon) {
      const l = document.querySelector('link[rel="icon"]');
      if (l) l.setAttribute('href', settings.favicon);
    }
  }, [lang, settings, scope]);

  const value: SiteCtx = {
    ready, error, settings, sections, categories, products, gallery, lang, setLang, t, block, loc, preview,
    reload: () => setTick((x) => x + 1),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSite(): SiteCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('SiteProvider missing');
  return c;
}
