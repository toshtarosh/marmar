# MARMAR — yagona tizim

Bitta Supabase bazasi atrofida uchta qism:

| Qism | Qayerda | Kim uchun |
|---|---|---|
| **Ichki dastur "MARMAR ustaxona"** | `index.html` (ildizda, avvalgidek) | Xodimlar: savdo, ombor, ishlar + **yangi "Sayt" bo'limi** |
| **Ommaviy sayt** | `site/` → `MARMAR.uz` | Mijozlar: katalog, galereya, ariza, SMS kabinet (UZ/RU) |
| **Admin panel** | `site/` → `MARMAR.uz/admin` | Egasi va administratorlar |
| **Baza** | `supabase/migrations/*.sql` | Hammasi uchun bitta |

Mavjud ichki dastur jadvallari va funksiyalari **o'zgartirilmagan**. Barcha yangi obyektlar `site_` prefiksi bilan.

```
supabase/
  migrations/
    20261202000001_site_core.sql            jadvallar, rollar, RLS, audit, analitika, storage, realtime
    20261202000002_site_seed.sql            kategoriyalar, bo'limlar, boshlang'ich sozlamalar (demo mahsulot YO'Q)
    20261202000003_internal_integration.sql ichki dastur buyurtmalarni ko'rishi uchun RPC
  functions/sms-hook/index.ts               SMS kodni Eskiz.uz orqali yuborish
site/                                       React + TypeScript + Tailwind + Supabase
  api/track.ts                              tashrifni yozish (mamlakat IP'dan, IP saqlanmaydi)
  api/admin-users.ts                        administrator yaratish (Service Role Key faqat shu yerda)
  src/public/*                              ommaviy sayt
  src/admin/*                               admin panel
index.html                                  ichki dastur (+ "Sayt" bo'limi)
```

---

## Ishga tushirish (bosqichma-bosqich)

### 1. Ma'lumotlar bazasi (5 daqiqa)
Supabase → **SQL Editor** → har bir faylni **tartib bilan** nusxalab, **Run**:
1. `20261202000001_site_core.sql`
2. `20261202000002_site_seed.sql`
3. `20261202000003_internal_integration.sql`
4. `20261202000004_site_hardening.sql`

> ✅ 02.12.2026: "Marmar" loyihasiga (mjhthzxdctpdpsgpkawe) to'rttala migratsiya qo'llangan va sinovdan o'tgan, `sms-hook` funksiyasi joylangan.

Fayllarni qayta ishga tushirish xavfsiz (mavjud ma'lumot o'chmaydi).

### 2. Supabase Auth sozlamalari
Authentication → **Providers**:
- **Email** — yoqilgan. *Confirm email* ni birinchi admin yaratilguncha o'chirib turing (yoki Users → **Add user** → *Auto confirm* bilan yarating).
- **Phone** — yoqing (mijozlar SMS bilan kirishi uchun). SMS provayderini tanlash shart emas — hook ishlatiladi (3-qadam).

Authentication → **URL Configuration** → Site URL: `https://marmar.uz`

### 3. SMS (Eskiz.uz)
1. Eskiz kabinetida SMS shablonini tasdiqlating, masalan: `MARMAR.uz tasdiqlash kodi: {code}` (Eskiz faqat tasdiqlangan matnni yuboradi).
2. Edge Function'ni joylang — Supabase → **Edge Functions** → *Deploy new function* → nomi `sms-hook`, ichiga `supabase/functions/sms-hook/index.ts` matnini qo'ying. **Verify JWT** — o'chirilgan bo'lsin.
   (Kompyuterdan CLI bilan: `supabase functions deploy sms-hook --no-verify-jwt`)
3. Authentication → **Hooks** → *Send SMS hook* → HTTPS → funksiya manzili. Berilgan secretni nusxalang.
4. Edge Functions → **Secrets**:
   - `SEND_SMS_HOOK_SECRET` = Hooks'dagi `v1,whsec_...`
   - `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`
   - `ESKIZ_FROM` = `4546` (yoki tasdiqlangan nik)
   - `SMS_TEMPLATE` = Eskiz'da tasdiqlangan matn, kod o'rniga `{code}`

### 4. Saytni joylash (Vercel)
1. vercel.com → **Add New Project** → GitHub'dan `toshtarosh/marmar`.
2. **Root Directory**: `site` (Framework: Vite — avtomatik).
3. **Environment Variables**:
   | Nomi | Qiymat | Izoh |
   |---|---|---|
   | `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` | ochiq |
   | `VITE_SUPABASE_ANON_KEY` | anon / publishable kalit | ochiq |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role kalit | **maxfiy**, faqat serverda |
4. **Deploy**.
5. Settings → **Domains** → `marmar.uz` va `www.marmar.uz` qo'shing. Domen ro'yxatdan o'tgan joyda (.uz registrator) Vercel ko'rsatgan DNS yozuvlarini kiriting (odatda `A 76.76.21.21` va `CNAME cname.vercel-dns.com`).

### 5. Birinchi administrator
`https://marmar.uz/admin` → **Bosh administratorni yaratish** → ism, email, parol. Birinchi yaratilgan hisob — **Super Admin**. Keyingi administratorlarni panel ichida, **Administratorlar** bo'limidan qo'shasiz.

### 6. Statistikani avtomatik tozalash (ixtiyoriy, tavsiya)
Database → Extensions → **pg_cron** ni yoqing, so'ng SQL Editor'da:
```sql
select cron.schedule('marmar-purge-analytics', '15 3 * * *', $$
  select public.site_purge_analytics(
    coalesce((select (value->'analytics'->>'retention_days')::int from public.site_settings where key='main'), 365))
$$);
```

### 7. Ichki dastur
Ichki dastur avvalgi manzilida ishlaydi. Admin va sotuvchilarda pastki menyuda **"Sayt"** bo'limi paydo bo'ladi:
- saytdan kelgan arizalar ro'yxati (yangilari soni belgida);
- holatni o'zgartirish (admin panelda ham darhol yangilanadi, tarixga "Ism (ustaxona)" deb yoziladi);
- **"Savdoga aylantirish"** — mijoz ismi, telefoni va izohi yangi savdo formasiga o'tadi; savdo saqlanganda ariza savdo raqami bilan bog'lanadi.

Alohida login kerak emas — ichki dastur tokeni mavjud `_me()` funksiyasi orqali tekshiriladi; faqat `admin` va `seller` rollari ruxsat oladi (bazada tekshiriladi), tarixga xodim ismi bazadan yoziladi.

---

## Tekshirish ro'yxati
- [ ] `marmar.uz` ochiladi, til O'z/Ру almashadi.
- [ ] Ariza yuboring (rasm bilan) → "Rahmat, ariza №…" chiqadi.
- [ ] Admin panelda ovozli signal + bildirishnoma, **Buyurtmalar**da ariza va rasmlar ko'rinadi.
- [ ] Ichki dasturda **Sayt** bo'limida shu ariza ko'rinadi; holatni o'zgartiring → admin panel tarixida ko'rinadi.
- [ ] Ikki marta "Yuborish" bosilganda bitta ariza yaratiladi.
- [ ] **Sayt kontenti** → Hero sarlavhasini o'zgartiring → **Preview** (o'zgarish ko'rinadi) → saytda hali eski → **E'lon qilish** → saytda yangi.
- [ ] **Rasmlar** → rasm yuklang (kesish oynasi) → galereyada ko'rinadi; tartibini o'zgartiring.
- [ ] **Mahsulotlar** → mahsulot qo'shing, yashiring → saytda yo'qoladi.
- [ ] **Sozlamalar** → telefon raqamini kiriting → footer va pastki panelda chiqadi. "Saytni to'xtatish" → texnik ishlar sahifasi.
- [ ] **Administratorlar** → "Buyurtmalar menejeri" yarating → u faqat buyurtmalarni ko'radi.
- [ ] **Audit log** → yuqoridagi barcha amallar kim/qachon bilan yozilgan.
- [ ] **Tashrifchilar** → o'z tashrifingiz mamlakat, qurilma, sahifalar bilan ko'rinadi (Vercel'da).
- [ ] `/kabinet` → telefon → SMS kod → "Mening buyurtmalarim"da o'sha raqamdan yuborilgan arizalar.

## Xavfsizlik
- Brauzerda faqat **anon** kalit. `SUPABASE_SERVICE_ROLE_KEY` faqat Vercel serverida (`site/api/*`).
- Barcha `site_*` jadvallarda **RLS**. Mehmon: faqat ko'rinadigan kontentni o'qiydi, buyurtmani faqat `site_submit_order()` orqali yaratadi (validatsiya, 1 soatda 5 ta limit, takrordan himoya).
- Mijoz rasmlari yopiq `order-uploads` bucket'da; faqat buyurtma huquqi borlar vaqtinchalik havola bilan ko'radi.
- Har bir rol faqat o'z bo'limlarini ko'radi — bu bazada ham (RLS), interfeysda ham tekshiriladi.
- Tashrif: tasodifiy ID, mamlakat/shahar, qurilma. **IP saqlanmaydi**, ism aniqlanmaydi. Mijoz cookie-oynada rad etsa — kuzatilmaydi.

## Ma'lum cheklovlar / keyingi qadamlar
- Mamlakatlar **reyting kartochkalari** bilan ko'rsatiladi; geografik dunyo xaritasi keyingi bosqichda qo'shilishi mumkin.
- E'lon qilinmagan qoralamalar API orqali texnik jihatdan o'qilishi mumkin (saytda faqat admin preview'da ko'rinadi) — maxfiy ma'lumotni qoralamaga yozmang.
- Telegram bot orqali yangi buyurtma xabari — keyingi bosqich uchun tavsiya.
