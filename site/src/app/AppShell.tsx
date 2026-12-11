import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Gem, House, Images, MessageCircle, Moon, PenLine, Phone, Share, Sun, WifiOff, X } from 'lucide-react';
import { useTheme, DARK_BG, DAY_BG, DAY_BAR } from '../lib/theme';
import { useSite } from '../lib/site';
import { getConsent, setConsent, setTrackingEnabled, trackPage, type Consent } from '../lib/tracking';
import { metrikaHit } from '../lib/metrika';
import { cls, phoneHref } from '../lib/format';
import { SEASON } from './season';
import Landscape from './Landscape';
import './app.css';
import './dark.css';
import './theme.css';
import { findProduct } from '../lib/types';

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/* ---------------- O'rnatish taklifi ---------------- */
function InstallSheet() {
  const { t } = useSite();
  const [bip, setBip] = useState<BIPEvent | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (isStandalone()) return;
    let dismissed = 0;
    try { dismissed = Number(localStorage.getItem('marmar_install_later') || 0); } catch { /* */ }
    if (Date.now() - dismissed < 7 * 864e5) return;
    const onBip = (e: Event) => { e.preventDefault(); setBip(e as BIPEvent); setShow(true); };
    window.addEventListener('beforeinstallprompt', onBip);
    const tm = isIOS() ? setTimeout(() => setShow(true), 8000) : undefined;
    return () => { window.removeEventListener('beforeinstallprompt', onBip); if (tm) clearTimeout(tm); };
  }, []);
  if (!show) return null;
  const later = () => { try { localStorage.setItem('marmar_install_later', String(Date.now())); } catch { /* */ } setShow(false); };
  return (
    <div className="n-card fixed inset-x-3 bottom-[96px] z-[60] mx-auto max-w-[520px] p-4">
      <div className="flex items-start gap-3">
        <img src="icon-192.png" alt="" className="h-12 w-12 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-bold leading-tight">{t('app.install.title')}</div>
          <p className="n-muted mt-1 text-[13px] leading-snug">
            {bip ? t('app.install.android') : <>{t('app.install.ios')} <Share size={13} className="inline -translate-y-0.5" /></>}
          </p>
        </div>
        <button onClick={later} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1f4f6] text-[color:var(--ink2)]" aria-label={t('app.install.later')}><X size={16} /></button>
      </div>
      {bip && (
        <div className="mt-3 flex gap-2">
          <button className="n-btn flex-1" onClick={async () => { await bip.prompt(); await bip.userChoice.catch(() => null); setShow(false); }}>{t('app.install.btn')}</button>
          <button className="n-btn-soft" onClick={later}>{t('app.install.later')}</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Asosiy qobiq ---------------- */
export default function AppShell() {
  const { ready, error, settings, t, lang, setLang, preview, products } = useSite();
  const loc = useLocation();
  const [consent, setC] = useState<Consent>(getConsent());
  const [online, setOnline] = useState(navigator.onLine);
  const theme = useTheme();

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', theme.dark ? DARK_BG : DAY_BAR);
    document.body.style.background = theme.dark ? DARK_BG : DAY_BG;
  }, [theme.dark]);

  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  useEffect(() => {
    if (!ready || preview) return;
    setTrackingEnabled(settings.analytics.enabled);
    const m = loc.pathname.match(/^\/mahsulot\/([^/]+)/);
    trackPage('/ilova' + (loc.pathname === '/' ? '' : loc.pathname), m ? findProduct(products, decodeURIComponent(m[1]))?.id : undefined, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname]);

  // Yandex Metrika (sarlavha yangilanishi uchun biroz kutib yuboriladi)
  useEffect(() => {
    if (!ready || preview || !settings.analytics.metrika_id) return;
    const tm = window.setTimeout(() => metrikaHit({ id: settings.analytics.metrika_id, webvisor: settings.analytics.webvisor, banner: settings.privacy.cookie_banner, consent }), 300);
    return () => window.clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname, loc.search, consent, settings.analytics.metrika_id]);

  if (!ready) {
    return (
      <div className="nat" data-season={SEASON}>
        <div className="n-backdrop" aria-hidden="true" />
        <Landscape season={SEASON} className="h-[62vh]" />
        <div className="mx-5 mt-6 h-5 w-2/3 animate-pulse rounded-full bg-white/80" />
        <div className="mx-5 mt-3 h-5 w-1/2 animate-pulse rounded-full bg-white/70" />
      </div>
    );
  }

  if (settings.maintenance && !preview) {
    return (
      <div className="nat flex flex-col" data-season={SEASON}>
        <Landscape season={SEASON} className="h-[50vh]" />
        <div className="px-8 py-8 text-center">
          <div className="n-title">{settings.site_name}</div>
          <p className="n-muted mt-3">{lang === 'ru' ? settings.maintenance_ru : settings.maintenance_uz}</p>
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn mt-6"><Phone size={17} />{settings.phones[0]}</a>}
        </div>
      </div>
    );
  }

  const tabs = [
    { to: '/', end: true, label: t('app.tab.home'), icon: House },
    { to: '/katalog', label: t('app.tab.catalog'), icon: Gem },
    { to: '/konstruktor', label: t('nav.constructor'), icon: PenLine },
    { to: '/ishlar', label: t('app.tab.works'), icon: Images },
    { to: '/ariza', label: t('app.tab.contact'), icon: MessageCircle },
  ];
  const showConsent = settings.privacy.cookie_banner && (settings.analytics.enabled || !!settings.analytics.metrika_id) && consent === 'unset';

  return (
    <div className="nat app" data-season={SEASON}>
      <div className="n-backdrop" aria-hidden="true" />
      <header className="n-header">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-8 object-contain" />
              : <span className="n-serif text-[22px] font-semibold tracking-[0.14em]">{settings.site_name}</span>}
          </Link>
          <div className="flex items-center gap-2">
            {settings.languages.length > 1 && (
              <div className="flex rounded-[14px] border border-white/80 bg-white/55 p-1 text-[12px] font-bold shadow-[inset_0_1px_0_#fff]">
                {settings.languages.map((l) => (
                  <button key={l} onClick={() => setLang(l)}
                    className={cls('rounded-[10px] px-2.5 py-1.5 transition', lang === l ? 'bg-[color:var(--ink)] text-white' : 'text-[color:var(--ink2)]')}>
                    {l === 'uz' ? "O'z" : 'Ру'}
                  </button>
                ))}
              </div>
            )}
            <button onClick={theme.toggle} className="n-icon-btn" aria-label={lang === 'ru' ? 'Ночной режим' : 'Tungi rejim'}>{theme.dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            {settings.phones[0] && (
              <a href={phoneHref(settings.phones[0])} className="n-icon-btn !bg-[color:var(--acc)] !text-white !shadow-none" aria-label={t('btn.call')}><Phone size={18} /></a>
            )}
          </div>
        </div>
        {preview && <div className="bg-amber-300 py-1 text-center text-[11px] font-bold text-[#1f2b33]">Preview · <a href="?preview=0" className="underline">chiqish</a></div>}
        {!online && <div className="flex items-center justify-center gap-1.5 bg-[#1f2b33] py-1 text-[11px] font-semibold text-white"><WifiOff size={12} />{t('app.offline')}</div>}
        {error && error !== 'NOT_CONFIGURED' && online && <div className="bg-red-50 py-1 text-center text-[11px] text-red-700">{error}</div>}
      </header>

      <main key={loc.pathname} className="n-page mx-auto max-w-xl pb-36"><Outlet /></main>

      {showConsent && (
        <div className="n-card fixed inset-x-3 bottom-[96px] z-[55] mx-auto max-w-[520px] p-4 text-[13px] text-[color:var(--ink2)]">
          {t('cookie.text')}
          <div className="mt-3 flex gap-2">
            <button className="n-btn flex-1 !min-h-[44px]" onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
            <button className="n-btn-soft flex-1 !min-h-[44px]" onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
          </div>
        </div>
      )}
      {!showConsent && <InstallSheet />}

      <nav className="n-tabbar" aria-label="Menyu">
        {tabs.map((tb) => (
          <NavLink key={tb.to} to={tb.to} end={tb.end} className={({ isActive }: { isActive: boolean }) => cls('n-tab', isActive && 'on')}>
            {({ isActive }: { isActive: boolean }) => (
              <>
                <tb.icon size={22} strokeWidth={isActive ? 2.3 : 1.9} />
                <span>{tb.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
