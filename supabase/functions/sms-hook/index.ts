// Supabase Auth "Send SMS Hook" → Eskiz.uz
// Mijoz telefon raqami bilan kirganda Supabase tasdiqlash kodini (OTP) yaratadi,
// bu funksiya esa uni Eskiz orqali SMS qilib yuboradi.
//
// Kerakli secretlar (supabase secrets set ...):
//   SEND_SMS_HOOK_SECRET   — Auth → Hooks bo'limida berilgan "v1,whsec_..." qiymat
//   ESKIZ_EMAIL, ESKIZ_PASSWORD — Eskiz kabinetidagi login
//   ESKIZ_FROM             — jo'natuvchi nomi (odatda "4546" yoki tasdiqlangan nik)
//   SMS_TEMPLATE           — ixtiyoriy, masalan: "toshtarosh.uz tasdiqlash kodi: {code}"
//                            (Eskiz faqat oldindan tasdiqlangan shablonni yuboradi!)
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';

const ESKIZ = 'https://notify.eskiz.uz/api';
let cachedToken: { value: string; at: number } | null = null;

async function eskizToken(force = false): Promise<string> {
  if (!force && cachedToken && Date.now() - cachedToken.at < 20 * 24 * 3600 * 1000) return cachedToken.value;
  const fd = new FormData();
  fd.append('email', Deno.env.get('ESKIZ_EMAIL') ?? '');
  fd.append('password', Deno.env.get('ESKIZ_PASSWORD') ?? '');
  const r = await fetch(`${ESKIZ}/auth/login`, { method: 'POST', body: fd });
  const j = await r.json().catch(() => ({}));
  const token = j?.data?.token;
  if (!r.ok || !token) throw new Error('Eskiz login failed');
  cachedToken = { value: token, at: Date.now() };
  return token;
}

async function sendSms(phone: string, text: string) {
  const mobile = phone.replace(/\D/g, '');
  const body = () => {
    const fd = new FormData();
    fd.append('mobile_phone', mobile);
    fd.append('message', text);
    fd.append('from', Deno.env.get('ESKIZ_FROM') ?? '4546');
    return fd;
  };
  let token = await eskizToken();
  let r = await fetch(`${ESKIZ}/message/sms/send`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: body() });
  if (r.status === 401) {
    token = await eskizToken(true);
    r = await fetch(`${ESKIZ}/message/sms/send`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: body() });
  }
  if (!r.ok) throw new Error(`Eskiz send failed: ${r.status} ${await r.text()}`);
}

Deno.serve(async (req) => {
  const payload = await req.text();
  const secret = (Deno.env.get('SEND_SMS_HOOK_SECRET') ?? '').replace('v1,whsec_', '');
  let data: { user: { phone: string }; sms: { otp: string } };
  try {
    const wh = new Webhook(secret);
    data = wh.verify(payload, Object.fromEntries(req.headers)) as typeof data;
  } catch {
    return new Response(JSON.stringify({ error: { http_code: 401, message: 'Invalid signature' } }), {
      status: 401, headers: { 'Content-Type': 'application/json' },
    });
  }

  const tpl = Deno.env.get('SMS_TEMPLATE') ?? 'toshtarosh.uz tasdiqlash kodi: {code}';
  try {
    await sendSms(data.user.phone, tpl.replace('{code}', data.sms.otp));
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: { http_code: 500, message: 'SMS yuborilmadi' } }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
  return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
});
