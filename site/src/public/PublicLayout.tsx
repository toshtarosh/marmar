import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Eye, Instagram, MapPin, Menu, Phone, Send, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { getConsent, setConsent, setTrackingEnabled, trackPage, type Consent } from '../lib/tracking';
import { cls, instagramHref, phoneHref, telegramHref } from '../lib/format';
import { SEASON, SEASON_SKY } from '../app/season';
import Landscape from '../app/Landscape';
import '../app/app.css';

export default function PublicLayout() {
  const { ready, error, settings, t, lang, setLang, preview } = useSite();
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [consent, setC] = useState<Consent>(getConsent());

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
    const m = loc.pathname.match(/^\/mahsulot\/([0-9a-f-]{36})/i);
    trackPage(loc.pathname, m?.[1], lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname]);

  useEffect(() => {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', SEASON_SKY[SEASON]);
    document.body.style.background = SEASON_SKY[SEASON];
  }, []);

  if (!ready) {
    return <div className="nat" data-season={SEASON}><Landscape season={SEASON} className="h-[70vh]" /></div>;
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

  const nav = [
    { to: '/katalog', label: t('nav.catalog') },
    { to: '/#about', label: t('nav.about') },
    { to: '/#gallery', label: t('nav.gallery') },
    { to: '/#contact', label: t('nav.contact') },
  ];
  const phone = settings.phones[0];
  const showBanner = settings.privacy.cookie_banner && settings.analytics.enabled && consent === 'unset';

  return (
    <div className="nat min-h-screen" data-season={SEASON}>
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

          <nav className="hidden items-center gap-8 lg:flex">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className="text-[15px] font-semibold text-[color:var(--ink2)] transition hover:text-[color:var(--acc)]">{n.label}</NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {settings.languages.length > 1 && (
              <div className="flex rounded-[14px] bg-white p-1 text-xs font-bold shadow-[inset_0_0_0_1px_var(--line)]">
                {settings.languages.map((l) => (
                  <button key={l} onClick={() => setLang(l)} className={cls('rounded-[10px] px-2.5 py-1.5 transition', lang === l ? 'bg-[color:var(--ink)] text-white' : 'text-[color:var(--ink2)]')}>
                    {l === 'uz' ? "O'z" : 'Ру'}
                  </button>
                ))}
              </div>
            )}
            {phone && <a href={phoneHref(phone)} className="hidden items-center gap-2 text-[15px] font-bold text-[color:var(--ink)] hover:text-[color:var(--acc)] md:flex"><Phone size={16} className="n-acc" />{phone}</a>}
            <Link to="/buyurtma" className="btn-gold hidden !px-5 !py-2.5 sm:inline-flex">{t('nav.order')}</Link>
            <button onClick={() => setOpen(true)} className="n-icon-btn lg:hidden" aria-label="Menu"><Menu size={20} /></button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-[color:var(--bg)] lg:hidden">
          <Landscape season={SEASON} className="h-[180px]" particles={false} />
          <div className="p-6 pt-4">
          <div className="flex items-center justify-between">
            <span className="n-serif text-[26px] font-semibold tracking-[0.14em]">{settings.site_name}</span>
            <button onClick={() => setOpen(false)} className="n-icon-btn" aria-label="Yopish"><X size={20} /></button>
          </div>
          <nav className="mt-10 flex flex-col gap-1">
            {nav.map((n) => <Link key={n.to} to={n.to} className="n-serif border-b border-[color:var(--line)] py-4 text-[28px] font-semibold">{n.label}</Link>)}
            <Link to="/kabinet" className="n-serif border-b border-[color:var(--line)] py-4 text-[28px] font-semibold">{t('nav.account')}</Link>
          </nav>
          <Link to="/buyurtma" className="btn-gold mt-8 w-full">{t('nav.order')}</Link>
          {phone && <a href={phoneHref(phone)} className="btn-ghost mt-3 w-full"><Phone size={16} />{phone}</a>}
          </div>
        </div>
      )}

      <main><Outlet /></main>

      <Landscape season={SEASON} className="mt-10 h-[160px] md:h-[220px]" particles={false} />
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
          </div>
          <div className="space-y-4 text-sm">
            {(lang === 'ru' ? settings.address_ru : settings.address_uz) && (
              <div><div className="label !text-white/55">{t('footer.address')}</div><div className="text-white/80">{lang === 'ru' ? settings.address_ru : settings.address_uz}</div></div>
            )}
            {settings.map_link && <a href={settings.map_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-white hover:text-white/80"><MapPin size={16} />{t('footer.map')}</a>}
          </div>
        </div>
        <div className="border-t border-white/5">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 pb-24 text-xs text-white/40 sm:flex-row sm:px-6 sm:pb-5">
            <span>© {new Date().getFullYear()} {settings.site_name}. {t('footer.rights')}</span>
            <Link to="/maxfiylik" className="hover:text-white/70">{t('footer.privacy')}</Link>
          </div>
        </div>
      </footer>

      {/* telefonda pastki tezkor panel */}
      <div className="fixed inset-x-3 bottom-0 z-40 flex gap-2 rounded-[22px] bg-white/90 p-2 shadow-[0_0_0_1px_rgba(31,43,51,.06),0_16px_40px_-16px_rgba(31,60,80,.45)] backdrop-blur-xl sm:hidden" style={{ marginBottom: 'max(10px, env(safe-area-inset-bottom))' }}>
        {phone && <a href={phoneHref(phone)} className="btn-ghost flex-1 !px-3"><Phone size={16} />{t('btn.call')}</a>}
        <Link to="/buyurtma" className="btn-gold flex-1 !px-3">{t('btn.order')}</Link>
      </div>

      {showBanner && (
        <div className="n-card fixed inset-x-3 bottom-24 z-50 mx-auto max-w-lg p-4 sm:bottom-4">
          <p className="n-muted text-sm">{t('cookie.text')} <Link to="/maxfiylik" className="n-acc underline">{t('footer.privacy')}</Link></p>
          <div className="mt-3 flex gap-2">
            <button className="btn-gold flex-1 !py-2" onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
            <button className="btn-ghost flex-1 !py-2" onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
