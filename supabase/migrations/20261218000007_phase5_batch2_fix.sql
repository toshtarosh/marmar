-- 5-bosqich, 2-to'plam tuzatish: "Jizzax viloyati" sahifasida qalin (**) ichidagi havolani parser
-- ko'rsatmaydi va matnda "](" xom qolardi. Ikki qatorda havola qalin belgisidan tashqariga chiqarildi.
-- Faqat body_uz o'zgaradi; eski matn md5 bilan tekshiriladi (boshqa qiymat bo'lsa hech narsa yangilanmaydi).
-- Qaytarish: supabase/rollback/20261218_phase5_batch2_fix_rollback.sql

update site_pages
set body_uz = $md$MARMAR Jizzax viloyatining barcha tumanlarida ishlaydi: yodgorlikni oʻz ustaxonamizda tayyorlaymiz, qabristonga yetkazib, oʻrnatib beramiz. Viloyatda ikkita ustaxonamiz bor — Jizzax shahrida va Doʻstlik tumanida. Ikkalasida ham tosh kesiladi, gravirovka qilinadi va buyurtma qabul qilinadi.

## Qaysi tumanlarda ishlaymiz
Jizzax shahri va viloyatning barcha tumanlari:
- Arnasoy tumani
- Baxmal tumani
- Doʻstlik tumani
- Forish tumani
- Gʻallaorol tumani
- Mirzachoʻl tumani
- Paxtakor tumani
- Sharof Rashidov tumani
- Yangiobod tumani
- Zafarobod tumani
- Zarbdor tumani
- Zomin tumani

Yetkazib berish narxi masofaga qarab kelishiladi. Oʻrnatish narxi 150 000 soʻmdan boshlanadi.

## Qaysi filialga murojaat qilish kerak
Sizga qaysi biri yaqin boʻlsa, oʻshanisiga. Ikkala filialda ham toʻliq ish bajariladi va tayyor yodgorliklar hamda tosh namunalarini koʻrib tanlash mumkin.
- [Jizzax shahar filiali](/jizzax) — Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida (moʻljal: Gʻani hoji somsaxonasi).
- [Doʻstlik filiali](/dostlik) — Doʻstlik tumani, avtoshoxbekat hududida.

Ikkalasi ham har kuni 9:00–17:00 ishlaydi. Telefonlar va xaritadagi yoʻl — sahifa pastidagi filial kartalarida.

## Ustaxonaga kela olmasangiz
Tumandan Jizzax yoki Doʻstlikka borish har doim ham qulay emas. Shuning uchun koʻp ishni masofadan hal qilish mumkin:
1. Telefon yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) orqali bogʻlanasiz — ish vaqtida 1 soat ichida javob beramiz.
2. Modelni [katalogdan](/katalog) tanlaysiz yoki [konstruktorda](/konstruktor) oʻzingiz yigʻasiz, portret uchun surat yuborasiz.
3. Dizaynni Telegramda koʻrib tasdiqlaysiz.
4. Qabriston nomi va moʻljallarni aytasiz — usta joyni oʻzi topadi.
5. Yodgorlik tayyorlanib, qabristonga yetkaziladi va oʻrnatiladi.

## Narx va muddat
- Tayyor modellar narxi — [katalogda](/katalog); model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi
- Taxminiy narx — [kalkulyatorda](/kalkulyator)
- Oldindan toʻlov — 50%, tayyorlash — 2 kundan 20 kungacha

Batafsil — [Narx, muddat va toʻlov](/shartlar).

## Boshqa viloyatlar va chet el
Boshqa viloyatlarga ham yetkazib beramiz, narxi masofaga qarab kelishiladi. Chet elda boʻlsangiz — [uzoqdan buyurtma](/uzoqdan-buyurtma): dizayn Telegramda tasdiqlanadi, toʻlov karta orqali, oʻrnatilgach foto va video hisobot yuboramiz.$md$, updated_at = now()
where slug = 'jizzax-viloyati' and md5(body_uz) = '13fc468096f2bfffbb7daf8cea887e74';
