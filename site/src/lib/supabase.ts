import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

export const supabaseConfigured = Boolean(url && key);

// Faqat ochiq (anon) kalit. Service Role Key bu yerda HECH QACHON ishlatilmaydi.
export const supabase = createClient(url || 'https://not-configured.supabase.co', key || 'not-configured', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});

const ERRORS: Record<string, string> = {
  ROLE: "Bu amal uchun huquqingiz yo'q",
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
  SERVER_NOT_CONFIGURED: 'Server sozlanmagan (SUPABASE_SERVICE_ROLE_KEY)',
  'Invalid login credentials': "Email yoki parol noto'g'ri",
};

export function errMsg(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e ?? '');
  for (const k of Object.keys(ERRORS)) if (m === k || m.startsWith(k + ':') || m.includes(k)) return ERRORS[k];
  if (/Failed to fetch|NetworkError/i.test(m)) return "Internet aloqasi yo'q";
  return m || 'Xatolik yuz berdi';
}

export const MEDIA_BUCKET = 'site-media';
export const ORDER_BUCKET = 'order-uploads';
