import { createClient } from '@supabase/supabase-js';

// Ochiq (public) qiymatlar — brauzerda ko'rinishi normal, ma'lumotlar RLS bilan himoyalangan.
// Vercel'da VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY berilsa, o'shalar ishlatiladi.
const DEFAULT_URL = 'https://mjhthzxdctpdpsgpkawe.supabase.co';
const DEFAULT_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qaHRoenhkY3RwZHBzZ3BrYXdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MjY4NDksImV4cCI6MjExMTIwMjg0OX0.zuY9RbtedvncYzkMifvys-rxNH0USJVz5w2txlaij5Q';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_ANON;

export const supabaseConfigured = Boolean(url && key);

// Faqat ochiq (anon) kalit. Service Role Key bu yerda HECH QACHON ishlatilmaydi.
export const supabase = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

const ERRORS: Record<string, string> = {
  ROLE: "Bu amal uchun huquqingiz yo'q",
  'Unsupported phone provider': 'SMS xizmati hozircha ulanmagan',
  BAD_SILL: "Padakolnik o'lchamlarini tekshiring",
  AUTH: 'Tizimga qaytadan kiring',
  EXISTS: 'Administrator allaqachon mavjud',
  BAD_NAME: "Ismni to'g'ri kiriting",
  BAD_PHONE: "Telefon raqamini to'liq kiriting",
  RATE_LIMIT: "Juda ko'p urinish. Birozdan keyin qayta yuboring",
  TOO_LONG: 'Izoh juda uzun',
  TOO_MANY_FILES: "Ko'pi bilan 6 ta fayl",
  BAD_FILE: "Fayl nomi noto'g'ri",
  EMAIL_TAKEN: 'Bu email bilan foydalanuvchi bor',
  SHORT_PASSWORD: "Parol kamida 8 belgidan iborat bo'lsin",
  BAD_EMAIL: "Email noto'g'ri",
  BAD_ROLE: "Rol noto'g'ri",
  SELF: "O'zingizni o'chira olmaysiz",
  DB_ERROR: 'Bazaga yozib bo\'lmadi',
  AUTH_ERROR: 'Foydalanuvchini yaratib bo\'lmadi',
  'Invalid login credentials': "Email yoki parol noto'g'ri",
  BAD_TEXT: "Fikr 10 belgidan uzun bo'lsin",
  BAD_RATING: 'Baho tanlang',
  DUPLICATE: 'Bu fikr allaqachon yuborilgan',
  NOT_FOUND: 'Topilmadi',
  BAD_INPUT: "Ma'lumotni to'liq kiriting",
  BAD_PERCENT: "Foizni to'g'ri kiriting (−90% … +500%)",
  BAD_ROUND: "Yaxlitlash noto'g'ri",
};

export function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e ?? '');
  for (const k of Object.keys(ERRORS)) if (m === k || m.startsWith(k + ':') || m.includes(k)) return ERRORS[k];
  if (/Failed to fetch|NetworkError/i.test(m)) return "Internet aloqasi yo'q";
  return m || 'Xatolik yuz berdi';
}

/** Sayt joylashgan yo'l, masalan "/" yoki "/marmar/sayt/" */
export const BASE: string = import.meta.env.BASE_URL || '/';
export const SUPABASE_URL = url;

export const MEDIA_BUCKET = 'site-media';
export const ORDER_BUCKET = 'order-uploads';
