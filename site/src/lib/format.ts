import type { Lang } from './types';

export function money(n: number | null | undefined, currency = 'UZS', lang: Lang = 'uz'): string {
  if (n === null || n === undefined) return '';
  const s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (currency === 'UZS') return `${s} ${lang === 'ru' ? 'сум' : "so'm"}`;
  if (currency === 'USD') return `$${s}`;
  return `${s} ${currency}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dateOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function duration(sec: number): string {
  if (!sec) return '0 s';
  const m = Math.floor(sec / 60), s = sec % 60;
  if (m >= 60) return `${Math.floor(m / 60)} soat ${m % 60} daq`;
  return m ? `${m} daq ${s} s` : `${s} s`;
}

export function phoneHref(p: string): string {
  return 'tel:' + p.replace(/[^\d+]/g, '');
}

export function telegramHref(v: string): string {
  if (!v) return '';
  if (/^https?:\/\//.test(v)) return v;
  return 'https://t.me/' + v.replace(/^@/, '').replace(/^t\.me\//, '');
}

export function instagramHref(v: string): string {
  if (!v) return '';
  if (/^https?:\/\//.test(v)) return v;
  return 'https://instagram.com/' + v.replace(/^@/, '');
}

/** "UZ" -> "🇺🇿" */
export function flag(cc: string | null | undefined): string {
  if (!cc || cc.length !== 2 || cc === '??') return '🌐';
  return String.fromCodePoint(...cc.toUpperCase().split('').map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

const COUNTRY_NAMES: Record<string, string> = {
  UZ: "O'zbekiston", RU: 'Rossiya', KZ: "Qozog'iston", KG: "Qirg'iziston", TJ: 'Tojikiston', TM: 'Turkmaniston',
  TR: 'Turkiya', US: 'AQSh', DE: 'Germaniya', KR: 'Janubiy Koreya', AE: 'BAA', GB: 'Buyuk Britaniya',
  UA: 'Ukraina', BY: 'Belarus', CN: 'Xitoy', PL: 'Polsha', IT: 'Italiya', FR: 'Fransiya', JP: 'Yaponiya', AF: "Afg'oniston",
};

export function countryName(cc: string | null | undefined): string {
  if (!cc || cc === '??') return "Noma'lum";
  try {
    const dn = new Intl.DisplayNames(['uz'], { type: 'region' });
    const v = COUNTRY_NAMES[cc] || dn.of(cc);
    return v || cc;
  } catch {
    return COUNTRY_NAMES[cc] || cc;
  }
}

export function cls(...a: (string | false | null | undefined)[]): string {
  return a.filter(Boolean).join(' ');
}
