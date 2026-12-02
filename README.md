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
  functions/sms-hook        SMS kodni Eskiz.uz orqali yuborish
  functions/site-track      tashrifni yozish (IP saqlanmaydi)
  functions/admin-users     administratorlarni boshqarish (faqat super admin)
  functions/first-admin     bosh administratorni yaratish (faqat bir marta)
api/track.js                                Vercel: mamlakatni aniqlab site-track'ga uzatadi
vercel.json                                 Vercel sozlamalari (qo'lda sozlash kerak emas)
site/                                       React + TypeScript + Tailwind + Supabase
  src/public/*                              ommaviy sayt
  src/admin/*                               admin panel
index.html                                  ichki dastur (+ "Sayt" bo'limi)
```

---

## Ishga tushirish

### ✅ Bajarilgan (Supabase, "Marmar" loyihasi)
- 5 ta migratsiya qo'llangan: jadvallar, RLS, rollar, audit, storage, realtime, ichki dastur integratsiyasi.
- Edge Functions joylangan: `site-track` (statistika), `admin-users` (administratorlar), `first-admin` (bosh admin), `sms-hook` (SMS).
- Maxfiy (service role) kalit faqat Supabase ichida — Vercel'ga kerak emas.
- Mijoz SMS-kabineti vaqtincha o'chirilgan (Eskiz ulanganda Sozlamalar'dan yoqiladi).

### 1. Manzillar (domen: toshtarosh.uz, GitHub Pages)
| | Manzil |
|---|---|
| Ommaviy sayt | https://toshtarosh.uz/ |
| Admin panel | https://toshtarosh.uz/admin |
| **Mobil ilova (PWA)** | https://toshtarosh.uz/ilova/ |
| Ichki dastur (xodimlar) | https://toshtarosh.uz/ustaxona/ |

DNS (domen registratorida): `@` → A `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; `www` → CNAME `toshtarosh.github.io`. Domen repodagi `CNAME` fayli orqali ulangan.
Eski `toshtarosh.github.io/marmar/...` havolalari avtomatik yangi domenga o'tadi; xodimlarning `#c=` havolalari `/ustaxona/` ga yo'naltiriladi.

`site/` papkasidagi kod `main` ga tushganda GitHub Actions (`.github/workflows/sayt.yml`) saytni yig'ib, domen ildiziga (`index.html`, `assets/`, `ilova/`) joylaydi. Ichki dastur `ustaxona/` papkasida. Qo'lda hech narsa qilinmaydi.

*Muqobil:* Vercel'ga ham joylash mumkin (`vercel.json` tayyor, kalit kerak emas) — u holda mamlakat IP bo'yicha aniqroq aniqlanadi.

### 2. Bosh administrator
`https://toshtarosh.uz/admin` → **Bosh administratorni yaratish** → ism, email, parol (kamida 8 belgi). Email xati kelmaydi — hisob darhol tayyor. Bu oyna faqat birinchi marta ishlaydi, shuning uchun saytni joylagan zahoti bajaring.

### 3. Domen (MARMAR.uz)
Domen ulanganda sayt `marmar.uz` ildizida ishlashi uchun build `VITE_BASE=/` bilan qilinadi (Vercel yoki alohida Pages repo). Bu bosqichni domen tayyor bo'lganda birga qilamiz.

### 4. SMS (Eskiz.uz) — keyinroq
1. Eskiz'da shablonni tasdiqlating, masalan: `MARMAR.uz tasdiqlash kodi: {code}`.
2. Supabase → Authentication → Providers → **Phone** yoqing.
3. Authentication → **Hooks** → *Send SMS hook* → HTTPS → `https://mjhthzxdctpdpsgpkawe.supabase.co/functions/v1/sms-hook`.
4. Edge Functions → **Secrets**: `SEND_SMS_HOOK_SECRET` (Hooks'dagi `v1,whsec_...`), `ESKIZ_EMAIL`, `ESKIZ_PASSWORD`, `ESKIZ_FROM`, `SMS_TEMPLATE`.
5. Admin panel → Sozlamalar → "Mijozlar SMS orqali ro'yxatdan o'tishi" ni yoqing.

### 5. Statistikani avtomatik tozalash (ixtiyoriy)
Database → Extensions → **pg_cron** yoqing, SQL Editor:
```sql
select cron.schedule('marmar-purge-analytics', '15 22 * * *', $$
  select public.site_purge_analytics(
    coalesce((select (value->'analytics'->>'retention_days')::int from public.site_settings where key='main'), 365))
$$);
```

### Ichki dastur
`main` branchdagi `index.html` da admin va sotuvchilar uchun **"Sayt"** bo'limi bor: arizalar, holatni o'zgartirish, **"Savdoga aylantirish"**. Token mavjud `_me()` orqali tekshiriladi; faqat `admin` va `seller` rollari kiradi (bazada tekshiriladi); tarixga xodim ismi bazadan yoziladi.

## Mobil ilova (PWA)
- Uslub: oq marmar · oltin · zumrad. Ochilishda “12 yillik mehnat” hisoblagichi.
- Ekranlar: Asosiy, Katalog, Mahsulot, Ishlar, **12 yil tarixi**, Ariza (pastki menyu).
- O'rnatish: iPhone — Safari → *Ulashish* → *Bosh ekranga qo'shish*; Android — Chrome'da *O'rnatish* taklifi chiqadi.
- Internet yo'qda ham oxirgi saqlangan ma'lumotlar bilan ochiladi (service worker).
- Boshqaruv: Admin → **Sayt kontenti → Ilova**: bosh ekran (va tashkil topgan yil), raqamlar, hikoya va iqtibos, tarix voqealari (yil, turi: yutuq / sinov / mukofot, rasm). Mahsulot, galereya, telefon va manzil sayt bilan umumiy. Ilova matnlari: **Barcha matnlar → Ilova**.
- Do'konlar (App Store / Google Play): hisoblar ochilgach shu ilova Capacitor orqali o'raladi — dizayn va kod o'zgarmaydi.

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
- [ ] **Tashrifchilar** → o'z tashrifingiz mamlakat, qurilma, sahifalar bilan ko'rinadi.
- [ ] `/kabinet` → telefon → SMS kod → "Mening buyurtmalarim"da o'sha raqamdan yuborilgan arizalar.

## Xavfsizlik
- Brauzerda faqat ochiq **anon** kalit. Service role kalit faqat Supabase Edge Functions ichida.
- Barcha `site_*` jadvallarda **RLS**. Mehmon: faqat ko'rinadigan kontentni o'qiydi, buyurtmani faqat `site_submit_order()` orqali yaratadi (validatsiya, 1 soatda 5 ta limit, takrordan himoya).
- Mijoz rasmlari yopiq `order-uploads` bucket'da; faqat buyurtma huquqi borlar vaqtinchalik havola bilan ko'radi.
- Har bir rol faqat o'z bo'limlarini ko'radi — bu bazada ham (RLS), interfeysda ham tekshiriladi.
- Tashrif: tasodifiy ID, mamlakat/shahar, qurilma. **IP saqlanmaydi**, ism aniqlanmaydi. Mijoz cookie-oynada rad etsa — kuzatilmaydi.

## Ma'lum cheklovlar / keyingi qadamlar
- GitHub Pages'da mamlakat brauzer vaqt mintaqasi bo'yicha aniqlanadi (IP ishlatilmaydi); shahar aniqlanmaydi. Vercel'da IP-geo bo'yicha aniqroq.
- Mamlakatlar **reyting kartochkalari** bilan ko'rsatiladi; geografik dunyo xaritasi keyingi bosqichda qo'shilishi mumkin.
- E'lon qilinmagan qoralamalar API orqali texnik jihatdan o'qilishi mumkin (saytda faqat admin preview'da ko'rinadi) — maxfiy ma'lumotni qoralamaga yozmang.
- Telegram bot orqali yangi buyurtma xabari — keyingi bosqich uchun tavsiya.
