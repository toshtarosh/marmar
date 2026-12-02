import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Eye, Instagram, MapPin, Menu, Phone, Send, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { getConsent, setConsent, setTrackingEnabled, trackPage, type Consent } from '../lib/tracking';
import { cls, instagramHref, phoneHref, telegramHref } from '../lib/format';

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

  if (!ready) {
    return <div className="grid min-h-screen place-items-center bg-granite-950"><div className="h-10 w-10 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" /></div>;
  }

  if (error === 'NOT_CONFIGURED') {
    return (
      <div className="grid min-h-screen place-items-center bg-granite-950 p-6 text-center text-white/80">
        <div><h1 className="font-display text-3xl text-gold-400">MARMAR</h1><p className="mt-3 text-sm">Sayt sozlanmagan: VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY kiritilishi kerak.</p></div>
      </div>
    );
  }

  if (settings.maintenance && !preview) {
    return (
      <div className="grain grid min-h-screen place-items-center bg-granite-950 p-6 text-center">
        <div className="max-w-md">
          {settings.logo ? <img src={settings.logo} alt={settings.site_name} className="mx-auto mb-6 h-16 object-contain" /> : <div className="font-display text-4xl text-gold-400">{settings.site_name}</div>}
          <p className="mt-4 text-white/75">{lang === 'ru' ? settings.maintenance_ru : settings.maintenance_uz}</p>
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
    <div className="min-h-screen bg-granite-950 text-white">
      {preview && (
        <div className="sticky top-0 z-[60] flex items-center justify-center gap-2 bg-amber-400 px-3 py-1.5 text-xs font-semibold text-black">
          <Eye size={14} /> Preview rejimi — e'lon qilinmagan o'zgarishlar ko'rsatilmoqda
          <a href="?preview=0" className="ml-2 underline">Chiqish</a>
        </div>
      )}

      <header className={cls('sticky z-50 border-b border-white/5 bg-granite-950/85 backdrop-blur-md', preview ? 'top-7' : 'top-0')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 md:h-20">
          <Link to="/" className="flex items-center gap-3">
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-9 w-auto object-contain md:h-11" />
              : <span className="font-display text-2xl font-bold tracking-[0.18em] text-gold-400 md:text-3xl">{settings.site_name}</span>}
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className="text-sm font-medium text-white/70 transition hover:text-gold-300">{n.label}</NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {settings.languages.length > 1 && (
              <div className="flex rounded-full border border-white/10 p-0.5 text-xs font-semibold">
                {settings.languages.map((l) => (
                  <button key={l} onClick={() => setLang(l)} className={cls('rounded-full px-2.5 py-1 uppercase transition', lang === l ? 'bg-gold-500 text-granite-950' : 'text-white/60 hover:text-white')}>
                    {l === 'uz' ? "O'z" : 'Ру'}
                  </button>
                ))}
              </div>
            )}
            {phone && <a href={phoneHref(phone)} className="hidden items-center gap-2 text-sm font-semibold text-white/85 hover:text-gold-300 md:flex"><Phone size={16} className="text-gold-400" />{phone}</a>}
            <Link to="/buyurtma" className="btn-gold hidden !px-5 !py-2.5 sm:inline-flex">{t('nav.order')}</Link>
            <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full border border-white/10 lg:hidden" aria-label="Menu"><Menu size={20} /></button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-[70] bg-granite-950/98 p-6 lg:hidden">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold tracking-[0.18em] text-gold-400">{settings.site_name}</span>
            <button onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border border-white/10" aria-label="Yopish"><X size={20} /></button>
          </div>
          <nav className="mt-10 flex flex-col gap-1">
            {nav.map((n) => <Link key={n.to} to={n.to} className="border-b border-white/5 py-4 font-display text-3xl text-white">{n.label}</Link>)}
            <Link to="/kabinet" className="border-b border-white/5 py-4 font-display text-3xl text-white">{t('nav.account')}</Link>
          </nav>
          <Link to="/buyurtma" className="btn-gold mt-8 w-full">{t('nav.order')}</Link>
          {phone && <a href={phoneHref(phone)} className="btn-ghost mt-3 w-full"><Phone size={16} />{phone}</a>}
        </div>
      )}

      <main><Outlet /></main>

      <footer id="footer" className="border-t border-white/5 bg-granite-900">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
          <div>
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-12 w-auto object-contain" />
              : <div className="font-display text-3xl font-bold tracking-[0.18em] text-gold-400">{settings.site_name}</div>}
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">{lang === 'ru' ? settings.seo.desc_ru : settings.seo.desc_uz}</p>
            <div className="mt-6 flex gap-3">
              {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/70 hover:border-gold-400 hover:text-gold-300" aria-label="Telegram"><Send size={17} /></a>}
              {settings.instagram && <a href={instagramHref(settings.instagram)} target="_blank" rel="noopener noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-white/70 hover:border-gold-400 hover:text-gold-300" aria-label="Instagram"><Instagram size={17} /></a>}
            </div>
          </div>
          <div className="space-y-4 text-sm">
            {settings.phones.length > 0 && (
              <div><div className="label">{t('footer.phone')}</div>{settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="block text-base font-semibold text-white hover:text-gold-300">{p}</a>)}</div>
            )}
            {(lang === 'ru' ? settings.hours_ru : settings.hours_uz) && (
              <div><div className="label">{t('footer.hours')}</div><div className="whitespace-pre-line text-white/80">{lang === 'ru' ? settings.hours_ru : settings.hours_uz}</div></div>
            )}
          </div>
          <div className="space-y-4 text-sm">
            {(lang === 'ru' ? settings.address_ru : settings.address_uz) && (
              <div><div className="label">{t('footer.address')}</div><div className="text-white/80">{lang === 'ru' ? settings.address_ru : settings.address_uz}</div></div>
            )}
            {settings.map_link && <a href={settings.map_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-gold-400 hover:text-gold-300"><MapPin size={16} />{t('footer.map')}</a>}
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
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-white/10 bg-granite-950/95 p-3 backdrop-blur sm:hidden" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
        {phone && <a href={phoneHref(phone)} className="btn-ghost flex-1 !px-3"><Phone size={16} />{t('btn.call')}</a>}
        <Link to="/buyurtma" className="btn-gold flex-1 !px-3">{t('btn.order')}</Link>
      </div>

      {showBanner && (
        <div className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-lg rounded-2xl border border-white/10 bg-granite-800 p-4 shadow-2xl sm:bottom-4">
          <p className="text-sm text-white/80">{t('cookie.text')} <Link to="/maxfiylik" className="text-gold-400 underline">{t('footer.privacy')}</Link></p>
          <div className="mt-3 flex gap-2">
            <button className="btn-gold flex-1 !py-2" onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
            <button className="btn-ghost flex-1 !py-2" onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
