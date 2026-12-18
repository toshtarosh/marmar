# Mahsulot rasmini almashtirish (xodimlar uchun)

**Nega kerak:** saytdagi mahsulot rasmlarida haqiqiy marhumlarning ismi, sanasi yoki
portreti ko'rinmasligi kerak, chunki oilalardan rozilik olinmagan. Bunday rasmlar
xiralashtirilgan nusxa yoki yozuvsiz tosh rasmi bilan almashtiriladi.

## 1. Rasmni tayyorlash

- Ism, sana va portret joyini xiralashtiring (blur) yoki tosh yozuvsiz turgan rasmni oling.
  Telefon galereyasidagi tahrirlash vositasi yoki istalgan rasm muharriri yetadi.
- Rasmni kattalashtirib tekshiring: hech bir harf yoki yuz tanilmasin.
- Format: JPG, PNG yoki WEBP, hajmi 5 MB gacha.

## 2. Ustaxona dasturida almashtirish

Rasm yuklash faqat **admin** huquqi bilan ishlaydi.

1. Ustaxona dasturiga kiring → **Ombor** → mahsulotni oching (masalan, GRANIT 120/60).
2. **"Saytda koʻrsatish"** bo'limida avval **"Rasm qoʻshish"** tugmasi bilan yangi rasmni yuklang.
   "Rasm yuklandi — Saqlash'ni bosing" degan yozuv chiqadi.
3. Eski rasm ustidagi **×** tugmasini bosing.
4. Bir nechta rasm bo'lsa, asosiysini tanlash uchun rasm ustiga bosing.
5. **"Saqlash"** tugmasini bosing.

Diqqat: mahsulotda bitta ham rasm qolmasa, u saytdan avtomatik yashiriladi. Shuning uchun
avval yangi rasmni qo'shing, keyin eskisini olib tashlang.

## 3. Saytda qachon o'zgaradi

- Sayt brauzerda ochilganda yangi rasm darhol ko'rinadi.
- Google va Yandex ko'radigan statik sahifalar har 3 soatda avtomatik yangilanadi (Toshkent
  vaqti bilan 02:07, 05:07, 08:07, 11:07, 14:07, 17:07, 20:07, 23:07 atrofida).
- O'sha yig'ishda eski rasmning saytdagi kichik nusxalari (WebP) avtomatik o'chiriladi.
  Buning uchun GitHub'da `SUPABASE_SERVICE_KEY` secret'i qo'shilgan bo'lishi kerak.

## 4. Eski asl rasm fayli

× tugmasi rasmni faqat mahsulot ro'yxatidan olib tashlaydi: asl fayl Supabase omborida
(`site-media/product/...`) qoladi va uning havolasini bilgan odam uni ochishi mumkin. Faylni
butunlay o'chirish uchun admin Supabase → Storage → `site-media` bo'limidan uni o'chiradi
yoki dasturchiga fayl nomini aytadi.
