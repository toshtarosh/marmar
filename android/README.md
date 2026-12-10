# MARMAR — Android ilova (APK)

Ichki dastur (https://toshtarosh.uz/ustaxona/) uchun Android qobiq (Trusted Web Activity).
Ilova ichida sayt ochiladi, shuning uchun dastur yangilansa APK'ni qayta o'rnatish shart emas.

- Yig'ish: `.github/workflows/android.yml` (shu papka o'zgarganda yoki Actions → "Run workflow").
- Natija: https://toshtarosh.uz/ustaxona/marmar.apk (+ `ustaxona/apk.json` — versiya va sana).
- Imzo kaliti: `release.keystore.enc` (shifrlangan). Paroli GitHub → Settings → Secrets → Actions → `APK_PASS`.
  Parolni yo'qotmang: kalit almashsa, xodimlar ilovani o'chirib qayta o'rnatishi kerak bo'ladi.
- `/.well-known/assetlinks.json` — sayt va ilova bog'liqligi (manzil qatori ko'rinmasligi uchun), o'zi yoziladi.

Oxirgi yig'ish: 2026-12-10 15:22
