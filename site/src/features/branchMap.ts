// Filial xaritasi: havoladan koordinata olish, Yandex/Google havolalari va xarita oynasi
import type { Branch } from '../lib/types';

/** Google/Yandex/Apple xarita havolasidan kenglik va uzunlikni ajratib olish (qisqa havolalarda bo'lmaydi) */
export function parseCoords(link: string): { lat: number; lng: number } | null {
  if (!link) return null;
  let s = link;
  try { s = decodeURIComponent(link); } catch { /* */ }
  const ok = (lat: number, lng: number) => (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null);
  // Yandex: ll=lng,lat yoki pt=lng,lat (avval uzunlik)
  const y = s.match(/[?&](?:ll|pt|whatshere\[point\])=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
  if (y && /yandex/i.test(s)) return ok(+y[2], +y[1]);
  // Google: @lat,lng yoki q=lat,lng / query=lat,lng ; Apple: ll=lat,lng yoki q=lat,lng
  const g = s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) || s.match(/[?&](?:q|query|ll|daddr|destination)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/)
    || s.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
  if (g) return ok(+g[1], +g[2]);
  return null;
}

export const hasCoords = (b: Branch) => b.lat != null && b.lng != null;

/** Yandex xarita oynasi (kalitsiz) */
export const yandexEmbed = (b: Branch) => `https://yandex.uz/map-widget/v1/?ll=${b.lng},${b.lat}&z=16&pt=${b.lng},${b.lat},pm2rdm`;
export const yandexOpen = (b: Branch) => `https://yandex.uz/maps/?pt=${b.lng},${b.lat}&z=17&l=map`;
export const yandexRoute = (b: Branch) => `https://yandex.uz/maps/?rtext=~${b.lat},${b.lng}&rtt=auto`;
export const googleOpen = (b: Branch) => `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`;

/** "Xaritada ochish" uchun eng yaxshi havola */
export function mapHref(b: Branch, lang: 'uz' | 'ru'): string {
  if (b.map_link) return b.map_link;
  if (hasCoords(b)) return yandexOpen(b);
  const a = lang === 'ru' ? b.address_ru || b.address_uz : b.address_uz;
  return a ? `https://yandex.uz/maps/?text=${encodeURIComponent(a)}` : '';
}
