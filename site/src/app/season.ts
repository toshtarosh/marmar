// Fasl: ilova ranglari va manzarasi yil fasliga qarab o'zgaradi (Toshkent vaqti bo'yicha).
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export function currentSeason(d = new Date()): Season {
  const m = d.getMonth(); // 0 = yanvar
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

/** URL'da ?fasl=bahor|yoz|kuz|qish bo'lsa — ko'rib chiqish uchun */
export function seasonFromUrl(): Season | null {
  try {
    const v = new URLSearchParams(location.search).get('fasl');
    const map: Record<string, Season> = { bahor: 'spring', yoz: 'summer', kuz: 'autumn', qish: 'winter' };
    return v && map[v] ? map[v] : null;
  } catch { return null; }
}

export const SEASON_NAME: Record<Season, { uz: string; ru: string }> = {
  spring: { uz: 'Bahor', ru: 'Весна' },
  summer: { uz: 'Yoz', ru: 'Лето' },
  autumn: { uz: 'Kuz', ru: 'Осень' },
  winter: { uz: 'Qish', ru: 'Зима' },
};

/** Status panel (theme-color) uchun osmon rangi */
export const SEASON_SKY: Record<Season, string> = {
  spring: '#cfe8f6',
  summer: '#bfe0f7',
  autumn: '#e7e1d6',
  winter: '#dde8f0',
};

export function greeting(lang: 'uz' | 'ru', d = new Date()): string {
  const h = d.getHours();
  if (lang === 'ru') return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
  return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech';
}

/** Sahifa foni (iPhone'da tortib qo'yib yuborganda ko'rinadigan rang) */
export const SEASON_BG: Record<Season, string> = {
  spring: '#edf5ea',
  summer: '#e9f3f9',
  autumn: '#f5eee4',
  winter: '#e8eff6',
};

/** Joriy sessiya uchun fasl (URL'dagi ?fasl= ustun) */
export const SEASON: Season = seasonFromUrl() || currentSeason();
