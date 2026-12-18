-- 5-bosqich, 2-to'plam: 4 ta yangi sahifa yozuvi (o'zbekcha lotin) — hududiy sahifalar va "Biz haqimizda" to'liq matni.
-- Foydalanuvchi 2026-12-18 da tasdiqlagan. Mavjud yozuvlarga tegilmaydi (slug band bo'lsa — hech narsa qilinmaydi).
-- YASHIRIN (visible = false) qo'shiladi: ularni ko'rsatadigan kod (PR #2 + 5-bosqich) jonli saytga chiqqach yoqiladi.
-- Aks holda PR #1 kodi bu sahifalarni statik HTML'ga yozib, React esa "topilmadi" deb ko'rsatgan bo'lardi.
-- Qaytarish: supabase/rollback/20261218_phase5_batch2_rollback.sql

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('jizzax', 'page', false, 20,
  $md$Jizzax shahrida qabr toshlari$md$,
  $md$Jizzax shahrida granit va marmardan qabr toshlari: Islom Karimov shoh koʻchasidagi ustaxona, namunalarni koʻrib tanlash, gravirovka va oʻrnatish.$md$,
  $md$Jizzax shahrida yaqinlaringizga yodgorlik oʻrnatmoqchi boʻlsangiz, MARMARning Jizzax shahar filialiga keling. Bu yerda tosh kesiladi, sayqallanadi va gravirovka qilinadi, buyurtma qabul qilinadi — yodgorlik bilan bogʻliq barcha ishni bir joyda hal qilasiz. Ustalarimiz tosh bilan 20 yildan beri ishlaydi.

## Filial qayerda
- **Manzil:** Jizzax shahri, Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida
- **Moʻljal:** Gʻani hoji somsaxonasi
- **Ish vaqti:** har kuni 9:00–17:00

Telefon raqami va xaritadagi yoʻl — sahifa pastidagi filial kartasida.

## Filialda nima qilish mumkin
- **Namunalarni koʻrish.** Tayyor yodgorliklar va tosh namunalarini oʻz koʻzingiz bilan koʻrib tanlaysiz.
- **Dizaynni kelishish.** Shakl, tosh, yozuv va portretni usta bilan birga tanlaysiz. Ish dizaynni maʼqullaganingizdan keyingina boshlanadi.
- **Tayyorlash.** Tosh shu filialda kesiladi, sayqallanadi, portret va yozuvlar qoʻlda gravirovka qilinadi. Muddat — buyurtma va kelishuvga qarab 2 kundan 20 kungacha.
- **Oʻrnatish.** Tayyor yodgorlikni Jizzax shahridagi qabristonga olib borib, oʻrnatamiz. Oʻrnatish narxi 150 000 soʻmdan boshlanadi.
- **Eski toshni almashtirish va taʼmirlash.** Eski yodgorlikni olib tashlab yangisini qoʻyamiz yoki xiralashgan yozuvlarni yangilaymiz.

## Qaysi toshdan
Yodgorliklarni granit va marmardan tayyorlaymiz. Granitni Hindiston va Ukrainadan keltiramiz; u mustahkam va deyarli parvarish talab qilmaydi. Portretli yodgorlik uchun qora granit eng mos: tasvir unda aniq koʻrinadi. Farqlari — [Tosh turlari](/tosh-turlari) sahifasida.

## Narx va toʻlov
- Tayyor modellar narxi [katalogda](/katalog) koʻrsatilgan. Model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi.
- Taxminiy narxni [kalkulyatorda](/kalkulyator) oldindan hisoblashingiz mumkin.
- Oldindan toʻlov — narxning 50 foizi. Filialda naqd pul, Click yoki Payme orqali toʻlash mumkin.

Batafsil — [Narx, muddat va toʻlov](/shartlar) sahifasida.

## Jizzaxdan uzoqdamisiz?
Boshqa shaharda yoki chet elda boʻlsangiz ham, yodgorlikni Jizzaxga kelmasdan buyurtma qilishingiz mumkin: dizaynni Telegramda tasdiqlaysiz, oldindan toʻlovni karta orqali qilasiz, oʻrnatilgach foto va video hisobot olasiz. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi. [Uzoqdan buyurtma haqida](/uzoqdan-buyurtma)

## Boshqa filial va hududlar
Ikkinchi ustaxonamiz — [Doʻstlik tumanida](/dostlik), u yerda ham toʻliq ish bajariladi va namunalarni koʻrish mumkin. Viloyatning barcha tumanlariga xizmat koʻrsatamiz — [Jizzax viloyati boʻylab](/jizzax-viloyati).$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('dostlik', 'page', false, 21,
  $md$Doʻstlik tumanida qabr toshlari$md$,
  $md$Doʻstlik tumanida granit va marmardan qabr toshlari: avtoshoxbekat hududidagi ustaxona, namunalar, qoʻlda portret gravirovkasi va oʻrnatish.$md$,
  $md$Doʻstlik tumanida qabr toshi kerak boʻlsa, MARMARning Doʻstlik filialiga murojaat qiling. Ustaxonamiz avtoshoxbekat hududida joylashgan: bu yerda granit va marmar kesiladi, sayqallanadi, portret va yozuvlar qoʻlda gravirovka qilinadi, tayyor yodgorlik esa qabristonga olib borib oʻrnatiladi. Ustalarimiz tosh bilan 20 yildan beri ishlaydi.

## Filial qayerda
- **Manzil:** Jizzax viloyati, Doʻstlik tumani, avtoshoxbekat hududida
- **Ish vaqti:** har kuni 9:00–17:00

Telefon raqami va xaritadagi yoʻl — sahifa pastidagi filial kartasida.

## Ustaxonaga kelsangiz
1. **Namunalarni koʻrasiz.** Tayyor yodgorliklar va tosh namunalarini koʻrib, rang va shaklni tanlaysiz.
2. **Yozuv va portretni kelishasiz.** Ism-sharif, sanalar, oyat yoki duo, portret joylashuvi — hammasi dizaynda koʻrsatiladi.
3. **Dizaynni tasdiqlaysiz.** Ish faqat siz maʼqullaganingizdan keyin boshlanadi.
4. **Oldindan toʻlov qilasiz.** Narxning 50 foizi — naqd pul, Click yoki Payme orqali.
5. **Yodgorlik tayyorlanadi va oʻrnatiladi.** Buyurtma va kelishuvga qarab 2 kundan 20 kungacha. Oʻrnatish narxi 150 000 soʻmdan boshlanadi.

## Portret va yozuv
Portretni usta qoʻlda, urma usulida — maxsus asbob bilan nuqtama-nuqta urib oʻyadi yoki rassom toshga chizadi. Qora granitda tasvir ayniqsa aniq chiqadi. Portret uchun aniq va yorugʻ surat kerak; eski yoki xira surat boʻlsa ham olib keling yoki yuboring — usta koʻrib, nima qilish mumkinligini aytadi. Batafsil — [Portret va yozuv gravirovkasi](/portret).

## Oʻrnatish va boshqa xizmatlar
- Doʻstlik tumanidagi qabristonlarga olib borib oʻrnatamiz. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi.
- Eski yodgorlikni olib tashlab, oʻrniga yangisini oʻrnatamiz.
- Eski toshni taʼmirlaymiz va xiralashgan yozuvlarni yangilaymiz.
- Granit, marmar va zarbanddan [padakolnik](/padakolnik) (deraza tokchasi) tayyorlaymiz.

Barcha xizmatlar — [Xizmatlar](/xizmatlar) sahifasida.

## Narx
Tayyor modellar narxi [katalogda](/katalog); model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi. Oʻz variantingiz narxini [kalkulyatorda](/kalkulyator) taxminan hisoblang. Toʻlov va muddatlar — [Narx, muddat va toʻlov](/shartlar).

## Yaqinlaringiz uzoqdami?
Oila aʼzolaringizdan biri Rossiyada, Qozogʻistonda yoki boshqa shaharda boʻlsa, buyurtmani masofadan ham berish mumkin: dizayn Telegramda tasdiqlanadi, oʻrnatilgach foto va video hisobot yuboramiz. [Uzoqdan buyurtma](/uzoqdan-buyurtma)

## Boshqa filial va hududlar
Ikkinchi ustaxonamiz — [Jizzax shahrida](/jizzax), Islom Karimov shoh koʻchasida. Viloyatning barcha tumanlariga xizmat koʻrsatamiz — [Jizzax viloyati boʻylab](/jizzax-viloyati).$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('jizzax-viloyati', 'page', false, 22,
  $md$Jizzax viloyati boʻylab qabr toshlari$md$,
  $md$Jizzax viloyatining barcha tumanlarida qabr toshi tayyorlash, yetkazib berish va oʻrnatish. Jizzax shahri va Doʻstlikda ikki ustaxona, masofadan buyurtma.$md$,
  $md$MARMAR Jizzax viloyatining barcha tumanlarida ishlaydi: yodgorlikni oʻz ustaxonamizda tayyorlaymiz, qabristonga yetkazib, oʻrnatib beramiz. Viloyatda ikkita ustaxonamiz bor — Jizzax shahrida va Doʻstlik tumanida. Ikkalasida ham tosh kesiladi, gravirovka qilinadi va buyurtma qabul qilinadi.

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
- **[Jizzax shahar filiali](/jizzax)** — Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida (moʻljal: Gʻani hoji somsaxonasi).
- **[Doʻstlik filiali](/dostlik)** — Doʻstlik tumani, avtoshoxbekat hududida.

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
Boshqa viloyatlarga ham yetkazib beramiz, narxi masofaga qarab kelishiladi. Chet elda boʻlsangiz — [uzoqdan buyurtma](/uzoqdan-buyurtma): dizayn Telegramda tasdiqlanadi, toʻlov karta orqali, oʻrnatilgach foto va video hisobot yuboramiz.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('biz-haqimizda', 'page', false, 23,
  $md$MARMAR haqida$md$,
  $md$MARMAR — 2014-yildan Jizzax viloyatidagi tosh ustaxonasi. Ustalar tajribasi 20 yil, Doʻstlik va Jizzaxda ikki ustaxona, qoʻlda gravirovka, aniq shartlar.$md$,
  $md$MARMAR — 2014-yildan beri Jizzax viloyatida qabr toshlari va yodgorliklar tayyorlaydigan tosh ustaxonasi. Ustalarimiz tosh bilan 20 yildan beri ishlaydi. Bizning ishimiz — yaqin insoningiz xotirasini toshda munosib va uzoq yillarga saqlab qolish.

## Oʻz ustaxonamiz
Doʻstlik tumanida va Jizzax shahrida ikkita ustaxonamiz bor. Ikkalasida ham toshni kesish, sayqallash, portret va yozuv gravirovkasi bajariladi, buyurtma qabul qilinadi. Ish oʻz ustaxonamizda bajarilgani uchun har bir yodgorlik boshidan oxirigacha bitta jamoa qoʻlidan oʻtadi. Ikkala filialda ham tayyor yodgorliklar va tosh namunalarini koʻrib tanlash mumkin.

## Qanday ishlaymiz
- **Dizayn oldindan.** Shakl, tosh, yozuv va portret dizaynda koʻrsatiladi. Ish faqat siz maʼqullaganingizdan keyin boshlanadi.
- **Aniq shartlar.** Oldindan toʻlov — 50%, tayyorlash — 2 kundan 20 kungacha, oʻrnatish — 150 000 soʻmdan. Katalog narxiga tosh va yozuv (ism-sharif va sanalar) kiradi; qolgani oldindan aytiladi.
- **Qoʻl mehnati.** Portretni usta urma usulida qoʻlda oʻyadi yoki rassom chizadi.
- **Masofadan ham.** Chet elda yoki boshqa shaharda boʻlganlar uchun buyurtma Telegram orqali, oʻrnatilgach foto va video hisobot yuboramiz.

## Material
Yodgorliklarni granit va marmardan tayyorlaymiz. Granitni Hindiston va Ukrainadan keltiramiz: u qattiq va zich, namni deyarli shimmaydi, yillar davomida rangini yoʻqotmaydi. Padakolniklar uchun zarband ham ishlatamiz. Qaysi tosh sizga mosligi — [Tosh turlari](/tosh-turlari) sahifasida.

## Qayerda ishlaymiz
Jizzax shahri va viloyatning barcha tumanlarida, boshqa viloyatlarga ham yetkazib beramiz. Filiallar: [Jizzax shahrida](/jizzax) va [Doʻstlik tumanida](/dostlik). Hududlar roʻyxati — [Jizzax viloyati boʻylab](/jizzax-viloyati).

## Bogʻlanish
Ish vaqti — har kuni 9:00–17:00. Qoʻngʻiroq qiling yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) ga yozing — ish vaqtida 1 soat ichida javob beramiz. Buyurtmani [onlayn ham](/buyurtma) qoldirishingiz mumkin.$md$)
on conflict (slug) do nothing;
