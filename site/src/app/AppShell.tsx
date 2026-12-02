import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Gem, History, House, Images, MessageCircle, Phone, Share, WifiOff, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { getConsent, setConsent, setTrackingEnabled, trackPage, type Consent } from '../lib/tracking';
import { cls, phoneHref } from '../lib/format';

export function useSince(): { since: number; years: number } {
  const { sections } = useSite();
  const since = Number(sections.find((s) => s.key === 'app_hero')?.content.since) || 2014;
  return { since, years: Math.max(1, new Date().getFullYear() - since) };
}

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/* ---------------- Ochilish ekrani (splash) ---------------- */
function Splash({ onDone }: { onDone: () => void }) {
  const { t, settings } = useSite();
  const { since, years } = useSince();
  const [n, setN] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (tm: number) => {
      const k = Math.min(1, (tm - t0) / 1500);
      setN(Math.round(years * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const a = setTimeout(() => setOut(true), 2500);
    const b = setTimeout(onDone, 3100);
    return () => { cancelAnimationFrame(raf); clearTimeout(a); clearTimeout(b); };
  }, [years, onDone]);
  return (
    <div onClick={() => { setOut(true); setTimeout(onDone, 400); }}
      className={cls('marble-bg fixed inset-0 z-[200] flex flex-col items-center justify-center px-8 text-center transition-opacity duration-500', out ? 'opacity-0' : 'opacity-100')}>
      <div className="animate-scale-in">
        {settings.logo
          ? <img src={settings.logo} alt={settings.site_name} className="mx-auto h-16 object-contain" />
          : <div className="gold-text gold-shine font-display text-[44px] font-bold tracking-[0.28em]">{settings.site_name}</div>}
      </div>
      <div className="gold-hair mx-auto mt-6 w-40 animate-fade-in" style={{ animationDelay: '300ms' }} />
      <div className="mt-6 animate-fade-up" style={{ animationDelay: '350ms' }}>
        <div className="gold-text font-display text-[120px] font-bold leading-none tabular-nums">{n}</div>
        <div className="mt-1 text-[13px] font-bold uppercase tracking-[0.35em] text-jade-700">{t('app.splash.years')}</div>
      </div>
      <div className="mt-8 animate-fade-up font-display text-[22px] italic text-ink-700" style={{ animationDelay: '800ms' }}>{t('app.splash.tagline')}</div>
      <div className="absolute bottom-12 animate-fade-in text-[12px] font-semibold tracking-[0.3em] text-ink-400" style={{ animationDelay: '1000ms' }}>
        {since} — {new Date().getFullYear()}
      </div>
    </div>
  );
}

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
    const tm = isIOS() ? setTimeout(() => setShow(true), 6000) : undefined;
    return () => { window.removeEventListener('beforeinstallprompt', onBip); if (tm) clearTimeout(tm); };
  }, []);
  if (!show) return null;
  const later = () => { try { localStorage.setItem('marmar_install_later', String(Date.now())); } catch { /* */ } setShow(false); };
  return (
    <div className="fixed inset-x-3 bottom-[92px] z-[60] animate-fade-up rounded-[24px] bg-white p-4 shadow-soft ring-1 ring-marble-200">
      <div className="flex items-start gap-3">
        <img src="icon-192.png" alt="" className="h-12 w-12 rounded-2xl shadow-soft" />
        <div className="min-w-0 flex-1">
          <div className="font-display text-[19px] font-semibold leading-tight text-ink-900">{t('app.install.title')}</div>
          <p className="mt-1 text-[13px] leading-snug text-ink-500">
            {bip ? t('app.install.android') : <>{t('app.install.ios')} <Share size={13} className="inline -translate-y-0.5 text-jade-600" /></>}
          </p>
        </div>
        <button onClick={later} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-marble-100 text-ink-500" aria-label={t('app.install.later')}><X size={16} /></button>
      </div>
      {bip && (
        <div className="mt-3 flex gap-2">
          <button className="ap-btn-jade flex-1 !py-3" onClick={async () => { await bip.prompt(); await bip.userChoice.catch(() => null); setShow(false); }}>{t('app.install.btn')}</button>
          <button className="ap-btn-ghost !py-3" onClick={later}>{t('app.install.later')}</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Asosiy qobiq ---------------- */
export default function AppShell() {
  const { ready, error, settings, t, lang, setLang, preview } = useSite();
  const loc = useLocation();
  const [splash, setSplash] = useState(() => { try { return !sessionStorage.getItem('marmar_splash'); } catch { return true; } });
  const [consent, setC] = useState<Consent>(getConsent());
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  useEffect(() => {
    if (!ready || preview) return;
    setTrackingEnabled(settings.analytics.enabled);
    const m = loc.pathname.match(/^\/mahsulot\/([0-9a-f-]{36})/i);
    trackPage('/ilova' + (loc.pathname === '/' ? '' : loc.pathname), m?.[1], lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loc.pathname]);

  const endSplash = () => { try { sessionStorage.setItem('marmar_splash', '1'); } catch { /* */ } setSplash(false); };

  if (!ready) return <div className="marble-bg min-h-screen" />;

  if (settings.maintenance && !preview) {
    return (
      <div className="marble-bg flex min-h-screen flex-col items-center justify-center p-8 text-center">
        <div className="gold-text font-display text-[40px] font-bold tracking-[0.25em]">{settings.site_name}</div>
        <p className="mt-4 max-w-xs text-ink-600">{lang === 'ru' ? settings.maintenance_ru : settings.maintenance_uz}</p>
        {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="ap-btn-jade mt-8"><Phone size={17} />{settings.phones[0]}</a>}
      </div>
    );
  }

  const tabs = [
    { to: '/', end: true, label: t('app.tab.home'), icon: House },
    { to: '/katalog', label: t('app.tab.catalog'), icon: Gem },
    { to: '/ishlar', label: t('app.tab.works'), icon: Images },
    { to: '/tarix', label: t('app.tab.story'), icon: History },
    { to: '/ariza', label: t('app.tab.order'), icon: MessageCircle },
  ];
  const showConsent = settings.privacy.cookie_banner && settings.analytics.enabled && consent === 'unset' && !splash;

  return (
    <div className="marble-bg min-h-screen text-ink-900">
      {splash && <Splash onDone={endSplash} />}

      {/* yuqori panel */}
      <header className="pt-safe sticky top-0 z-40 border-b border-marble-200/60 bg-marble-50/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-5">
          <Link to="/" className="flex items-center">
            {settings.logo
              ? <img src={settings.logo} alt={settings.site_name} className="h-8 object-contain" />
              : <span className="gold-text font-display text-[24px] font-bold tracking-[0.24em]">{settings.site_name}</span>}
          </Link>
          <div className="flex items-center gap-2">
            {settings.phones[0] && (
              <a href={phoneHref(settings.phones[0])} className="jade-grad grid h-9 w-9 place-items-center rounded-full text-white shadow-jade" aria-label={t('btn.call')}><Phone size={16} /></a>
            )}
            {settings.languages.length > 1 && (
              <div className="flex rounded-full bg-white p-0.5 text-[12px] font-bold shadow-soft ring-1 ring-marble-200">
                {settings.languages.map((l) => (
                  <button key={l} onClick={() => setLang(l)} className={cls('rounded-full px-2.5 py-1.5 transition', lang === l ? 'gold-grad text-ink-900' : 'text-ink-500')}>{l === 'uz' ? "O'z" : 'Ру'}</button>
                ))}
              </div>
            )}
          </div>
        </div>
        {preview && <div className="bg-amber-300 py-1 text-center text-[11px] font-bold text-ink-900">Preview · <a href="?preview=0" className="underline">chiqish</a></div>}
        {!online && <div className="flex items-center justify-center gap-1.5 bg-ink-800 py-1 text-[11px] font-semibold text-white"><WifiOff size={12} />{t('app.offline')}</div>}
        {error && error !== 'NOT_CONFIGURED' && online && <div className="bg-red-50 py-1 text-center text-[11px] text-red-700">{error}</div>}
      </header>

      <main className="mx-auto max-w-xl pb-32"><Outlet /></main>

      {showConsent && (
        <div className="fixed inset-x-3 bottom-[92px] z-[55] rounded-[22px] bg-white p-4 text-[13px] text-ink-600 shadow-soft ring-1 ring-marble-200">
          {t('cookie.text')}
          <div className="mt-3 flex gap-2">
            <button className="ap-btn-jade flex-1 !py-2.5 !text-[14px]" onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
            <button className="ap-btn-ghost flex-1 !py-2.5 !text-[14px]" onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
          </div>
        </div>
      )}
      {!showConsent && !splash && <InstallSheet />}

      {/* pastki menyu */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-marble-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto grid max-w-xl grid-cols-5 px-2 pt-2">
          {tabs.map((tb) => (
            <NavLink key={tb.to} to={tb.to} end={tb.end} className="group flex flex-col items-center gap-1 py-1">
              {({ isActive }: { isActive: boolean }) => (
                <>
                  <span className={cls('grid h-9 w-12 place-items-center rounded-full transition', isActive ? 'gold-grad text-ink-900 shadow-glow' : 'text-ink-400')}>
                    <tb.icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                  </span>
                  <span className={cls('text-[10.5px] font-bold tracking-wide', isActive ? 'text-jade-700' : 'text-ink-400')}>{tb.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
