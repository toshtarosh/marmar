// Tungi rejim: 'auto' — telefon/kompyuter sozlamasiga qarab. Tanlov sayt, ilova va ichki dastur uchun umumiy (bir xil kalit).
// Faqat .nat (ommaviy sayt va mobil ilova) uslublariga ta'sir qiladi — admin panel o'zgarmaydi.
import { useEffect, useState } from 'react';

export type ThemePref = 'light' | 'dark' | 'auto';
/** tungi: qora granit; kunduzgi: sharqona naqsh (qum fon, ko'k sarlavha) */
export const DARK_BG = '#0b0b0c';
export const DAY_BG = '#f3ece0';
export const DAY_BAR = '#1d4f8a';
const KEY = 'marmar_theme';
const EVT = 'marmar-theme';

export function getThemePref(): ThemePref {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch { return 'auto'; }
}
const sysDark = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
export function resolveTheme(p: ThemePref = getThemePref()): 'light' | 'dark' { return p === 'auto' ? (sysDark() ? 'dark' : 'light') : p; }

export function applyTheme() {
  const t = resolveTheme();
  document.documentElement.dataset.theme = t;
  document.documentElement.style.background = t === 'dark' ? DARK_BG : '';
}


export function setThemePref(p: ThemePref) {
  try { if (p === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* */ }
  applyTheme();
  window.dispatchEvent(new Event(EVT));
}

/** Sayt/ilova qobig'ida chaqiriladi: mavzuni qo'llaydi va o'zgarishlarni kuzatadi; chiqib ketganda (admin) olib tashlaydi. */
export function useTheme() {
  const [pref, setPref] = useState<ThemePref>(getThemePref);
  const [dark, setDark] = useState(() => resolveTheme() === 'dark');
  useEffect(() => {
    const sync = () => { applyTheme(); setPref(getThemePref()); setDark(resolveTheme() === 'dark'); };
    sync();
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const onStore = (e: StorageEvent) => { if (e.key === KEY) sync(); };
    mq?.addEventListener?.('change', sync);
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', onStore);
    return () => {
      mq?.removeEventListener?.('change', sync);
      window.removeEventListener(EVT, sync);
      window.removeEventListener('storage', onStore);
      delete document.documentElement.dataset.theme;
      document.documentElement.style.background = '';
    };
  }, []);
  return { pref, dark, toggle: () => setThemePref(dark ? 'light' : 'dark'), set: setThemePref };
}
