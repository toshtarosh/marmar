-- 6-bosqich (blog), 3-to'plam (o'zbekcha): 3 ta yangi maqola (6, 10, 11-mavzular). Foydalanuvchi 2026-12-18 da tasdiqlagan.
-- Maqolalar YASHIRIN (visible=false) yoziladi: ruscha tarjima tasdiqlangach ikkala til birga ochiladi.
-- Mavjud qatorlar o'zgarmaydi. Oxirida natija md5 bilan tekshiriladi: mos kelmasa migratsiya bekor qilinadi.
-- Qaytarish: supabase/rollback/20261218_phase6_blog3_rollback.sql

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('qabr-toshi-buyurtma-qilish', 'article', false, 16,
  $md$Qabr toshi buyurtma qilishda nimalarga eʼtibor berish kerak?$md$,
  $md$Qabr toshi buyurtmasida nimaga qarash kerak: tosh va oʻlcham, narxga nima kiradi, yozuvni tekshirish, dizayn, toʻlov, oʻrnatish. Nazorat roʻyxati bilan.$md$,
  $md$Qisqa javob: qabr toshi buyurtma qilishda eng muhimi — **tosh, oʻlcham va narxga nima kirishini aniq kelishish, yozuv va sanalarni harfma-harf tekshirish hamda dizaynni ish boshlanishidan oldin tasdiqlash**. Shu uch narsa toʻgʻri qilinsa, keyin kutilmagan xarajat ham, yozuvdagi xato ham boʻlmaydi.

Quyida — buyurtmaning har bir bosqichida nimaga eʼtibor berish kerakligi va oxirida qisqa nazorat roʻyxati.

## 1. Tosh: turi, rangi va sifati
Yodgorlik koʻp yillar ochiq havoda turadi, shuning uchun tosh tanlash — eng muhim qaror.

- **Granit yoki marmar.** Granit qattiq, namni deyarli shimmaydi va kam parvarish talab qiladi; marmar nafis, lekin yumshoqroq. Farqi — [Granit yoki marmar](/maqolalar/granit-yoki-marmar) maqolasida.
- **Portretli yodgorlik** uchun eng aniq natijani qora granit beradi — [Qora granit qabr toshi: afzalliklari va kamchiliklari](/maqolalar/qora-granit-afzalliklari).
- **Sifatini oʻz koʻzingiz bilan koʻring.** Rangi bir tekis, sayqali oynadek boʻlsin, chetlarida yoriq va uchgan joy boʻlmasin. Ikkala filialimizda — Doʻstlik va Jizzaxda — tosh namunalari bor.
- **Tosh qayerdan kelganini soʻrang.** Biz granitni Hindiston va Ukrainadan keltiramiz, marmar — Oʻzbekistonniki.

## 2. Oʻlcham va shakl
- **Oʻlcham.** Katalogdagi modellarning oʻlchami koʻrsatilgan, masalan GRANIT 100/50 — 100/50/2, GRANIT 120/60 — 120/60/2. Qabristondagi joy kattaligini va atrofdagi yodgorliklarni hisobga oling: shubha boʻlsa, joyning suratini ustaga yuboring.
- **Shakl.** Tayyor modellarni [katalogdan](/katalog) tanlash yoki shakl, tosh va yozuv joylashuvini [konstruktorda](/konstruktor) oʻzingiz yigʻib koʻrish mumkin.

## 3. Narxga nima kiradi — oldindan aniqlang
Eng koʻp tushunmovchilik shu yerda boʻladi: bir joyda narx «hammasi bilan», boshqasida faqat tosh uchun aytiladi.

- **Bizda katalogdagi narxga** tosh va yozuv (ism-sharif va sanalar) kiradi.
- **Alohida hisoblanadi:** portret, qoʻshimcha yozuv va naqshlar, oʻrnatish (150 000 soʻmdan), yetkazib berish (masofaga qarab), vaza va plita.
- Bu qismlarning narxi ish boshlanishidan oldin aytiladi.

Takliflarni solishtirganda nimalarni soʻrash kerakligi — [Qabr toshi narxi nimaga bogʻliq?](/maqolalar/qabr-toshi-narxi) maqolasida. Taxminiy umumiy narxni [kalkulyatorda](/kalkulyator) hisoblashingiz mumkin.

## 4. Yozuv: harfma-harf tekshiring
Toshga oʻyilgan xatoni tuzatib boʻlmaydi, shuning uchun yozuvga alohida eʼtibor bering:

- **Ism-sharifni** qanday yozilishi kerak boʻlsa, xuddi shunday, harfma-harf yozib yuboring. Qaysi yozuvda — lotin yoki kirillda — boʻlishini ham ayting.
- **Sanalarni** hujjat boʻyicha tekshiring: kun, oy va yil tartibi toʻgʻrimi?
- **Arabcha yozuvlar** — Bismilloh, oyat va duolar. Qaysi birini yozishni bilmasangiz, ustadan soʻrang.
- **Xotira soʻzlari** — matnni toʻliq va aniq yozib yuboring.
- Yozuv rangini tanlang: boʻyalmagan, oq yoki oltin.

## 5. Portret uchun surat
Portret uchun yuz aniq va yorugʻ koʻrinadigan asl surat kerak. Telegramda suratni «fayl» sifatida yuborsangiz, sifati pasaymaydi. Portret tushirishning uch usuli va suratga talablar — [Qabr toshiga portret qanday tushiriladi?](/maqolalar/portret-qanday-tushiriladi) maqolasida.

## 6. Dizaynni tasdiqlash — eng muhim qadam
Ish faqat siz dizaynni maʼqullaganingizdan keyin boshlanadi. Tasdiqlashdan oldin dizaynda quyidagilarni tekshiring:

- toshning shakli va oʻlchami;
- har bir harf va raqam — ism-sharif, sanalar, oyat va xotira soʻzlari;
- yozuvlar va portretning joylashuvi va oʻlchami;
- naqshlar (hilol va yulduz, gul va boshqalar) va yozuv rangi.

Maslahat: dizaynni oiladan yana bir kishiga koʻrsating — boshqa odam koʻpincha siz eʼtibor bermagan xatoni koʻradi.

## 7. Toʻlov va muddat
- **Oldindan toʻlov** — narxning 50 foizi, qolgani kelishuvga koʻra.
- **Toʻlov usullari** — ustaxonada naqd pul, Click yoki Payme; uzoqdan buyurtmada — karta orqali.
- **Muddat** — buyurtma va kelishuvga qarab 2 kundan 20 kungacha. Buyurtma holatini [kuzatish](/kuzatish) sahifasida bilib olasiz.

Barcha shartlar — [Narx, muddat va toʻlov](/shartlar) sahifasida.

## 8. Oʻrnatish va yetkazish
- Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi.
- Oʻrnatishda tosh ostiga beton poydevor quyiladi va ish bir kunda bajariladi.
- Oʻrnatish kuni oiladan kimdir qabristonda boʻlgani yaxshi, lekin shart emas.
- Qishda oʻrnatish ob-havoga qarab: yer muzlagan yoki qattiq yomgʻirli kunlarda boshqa kunga koʻchiriladi.

Oʻrnatish qanday oʻtishi — [Qabr toshi qanday oʻrnatiladi?](/maqolalar/qabr-toshini-ornatish) maqolasida.

## 9. Uzoqdan buyurtma qilsangiz
Chet elda yoki boshqa shaharda boʻlsangiz, hammasini masofadan hal qilish mumkin: dizaynni Telegramda tasdiqlaysiz, oldindan toʻlovni karta orqali qilasiz, oʻrnatilgach foto va video hisobot olasiz. Batafsil — [Uzoqdan buyurtma](/uzoqdan-buyurtma) sahifasida.

## Qisqa nazorat roʻyxati
1. Tosh turi va rangi tanlandi, namunasi koʻrildi.
2. Oʻlcham va shakl kelishildi.
3. Narxga nima kirishi va nima alohida ekani aniq.
4. Ism-sharif harfma-harf, sanalar hujjat boʻyicha tekshirildi.
5. Portret uchun asl, aniq surat yuborildi.
6. Dizayn har bir harfigacha tekshirilib, tasdiqlandi.
7. Oldindan toʻlov, muddat va oʻrnatish kuni kelishildi.

Savolingiz boʻlsa, ustaga qoʻngʻiroq qiling yoki Telegramga yozing — ish vaqtida (9:00–17:00) 1 soat ichida javob beramiz. Buyurtmani [buyurtma formasi](/buyurtma) orqali ham qoldirishingiz mumkin.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('qabr-toshini-ornatish', 'article', false, 17,
  $md$Qabr toshi qanday oʻrnatiladi?$md$,
  $md$Qabr toshini oʻrnatish bosqichma-bosqich: yangi qabrga qachon oʻrnatiladi, beton poydevor, bir kunlik ish tartibi, keyingi haftalar va oʻrnatish narxi.$md$,
  $md$Qisqa javob: tayyor yodgorlik qabristonga olib boriladi, joy tayyorlanadi, tosh ostiga **beton poydevor** quyiladi va tosh oʻsha kuni oʻrnatilib, tik va tekis turishi tekshiriladi. Bizda oʻrnatish **bir kunda** bajariladi, narxi **150 000 soʻmdan** boshlanadi. Yangi qabrga qachon oʻrnatish mumkinligini usta qabrni koʻrib aytadi.

Quyida — oʻrnatishgacha nimani hal qilish kerak, ish qanday bosqichlarda oʻtadi va oʻrnatishdan keyin nimaga eʼtibor berish kerak.

## Yangi qabrga qachon oʻrnatish mumkin
Yangi qabr ustidagi tuproq bir necha oy davomida choʻkib boradi. Agar yodgorlik tuproq hali choʻkmasdan oʻrnatilsa, keyinchalik qiyshayishi mumkin. Shuning uchun aniq muddatni usta qabrni koʻrib aytadi: tuproq holatiga qarab, qachon oʻrnatish toʻgʻri boʻlishini maslahat beradi.

Yodgorlikni oldindan buyurtma qilib, tayyorlab qoʻyish mumkin — oʻrnatish kuni esa usta bilan alohida kelishiladi.

## Oʻrnatishdan oldin nimani hal qilish kerak
- **Joy.** Qabriston nomi va moʻljallarni ayting — usta joyni oʻzi topadi.
- **Kun.** Oʻrnatish kuni oldindan kelishiladi. Qishda ob-havoga qarab: yer muzlagan yoki qattiq yomgʻirli kunlarda oʻrnatish boshqa kunga koʻchiriladi.
- **Oiladan kimdir boʻlsa yaxshi.** Bu shart emas, lekin oila aʼzosi qabristonda boʻlsa, joyni koʻrsatadi va ishni oʻz koʻzi bilan koʻradi.
- **Qoʻshimchalar.** Vaza va plita (yashik) buyurtma qilingan boʻlsa, ular ham shu kuni oʻrnatiladi.
- **Yetkazib berish.** Jizzax viloyatining barcha tumanlariga va boshqa viloyatlarga yetkazamiz; narxi masofaga qarab kelishiladi.

## Oʻrnatish bosqichlari
Bizda butun ish bir kunda bajariladi:

1. **Yodgorlik qabristonga olib kelinadi.** Tayyor tosh va qoʻshimcha qismlar ustaxonadan qabristonga yetkaziladi.
2. **Joy tayyorlanadi.** Yodgorlik turadigan joy belgilanadi va poydevor uchun tayyorlanadi.
3. **Beton poydevor quyiladi.** Poydevor yodgorlik ogʻirligini teng taqsimlaydi va uni tuproq harakatidan himoya qiladi — tosh yillar oʻtib qiyshaymasligi uchun aynan poydevor muhim.
4. **Tosh oʻrnatiladi.** Yodgorlik poydevorga oʻrnatilib, tik va tekis turishi tekshiriladi.
5. **Qoʻshimchalar oʻrnatiladi.** Plita va vaza buyurtma qilingan boʻlsa, ular ham joyiga qoʻyiladi.
6. **Ish topshiriladi.** Oila aʼzosi qabristonda boʻlsa, ishni koʻrib qabul qiladi. Uzoqda boʻlsangiz, foto va video hisobot yuboramiz.

## Poydevor nega kerak
Baʼzan tosh toʻgʻridan-toʻgʻri tuproqqa yoki shagʻal ustiga qoʻyiladi. Bu arzonroq tuyulishi mumkin, lekin tuproq yomgʻir va qor suvidan yuviladi va choʻkadi — poydevorsiz tosh bir-ikki yildayoq qiyshayishi mumkin. Beton poydevor bu xavfni kamaytiradi, shuning uchun yangi yodgorlik oʻrnatishda tosh ostiga beton poydevor quyamiz. Eski tosh almashtirilganda esa eski poydevorni qoldirish yoki yangisini quyishni usta uning holatiga qarab hal qiladi — [Eski qabr toshini qanday almashtirish mumkin?](/maqolalar/eski-qabr-toshini-almashtirish)

## Oʻrnatishdan keyingi birinchi haftalar
Beton toʻliq mustahkamlikka birdaniga emas, bir necha hafta davomida yetadi. Shuning uchun birinchi haftalarda:

- yodgorlikka suyanmang va ustiga chiqmang;
- toshga ogʻir narsa qoʻymang yoki suyab qoʻymang;
- tosh atrofidagi tuproqni chuqur kovlamang.

Keyinchalik yiliga bir-ikki marta, ayniqsa qishdan keyin, yodgorlikni koʻzdan kechirib turing: tik turibdimi, poydevorda yoriq yoʻqmi. Nimalarga qarash kerakligi — [Granit yodgorlikni uzoq yillar qanday saqlash mumkin?](/maqolalar/yodgorlikni-parvarish-qilish) maqolasida, tozalash tartibi — [Qabr toshini qanday tozalash kerak?](/maqolalar/qabr-toshini-tozalash) maqolasida.

## Oʻrnatish narxi
Oʻrnatish narxi **150 000 soʻmdan** boshlanadi, aniq narx joy va ish hajmiga qarab kelishiladi. Yetkazib berish narxi masofaga bogʻliq. Eski toshni olib tashlab, oʻrniga yangisini qoʻyish kerak boʻlsa, eski toshni olib tashlash (demontaj) narxi alohida — usta oldindan aytadi.

Katalogdagi model narxiga oʻrnatish kirmaydi: unga tosh va yozuv (ism-sharif va sanalar) kiradi. Yodgorlikning umumiy narxi qanday yigʻilishi — [Qabr toshi narxi nimaga bogʻliq?](/maqolalar/qabr-toshi-narxi) maqolasida, barcha shartlar — [Narx, muddat va toʻlov](/shartlar) sahifasida.

## Koʻp soʻraladigan savollar
### Oʻrnatish qancha vaqt oladi?
Bizda poydevor quyish va toshni oʻrnatish bir kunda bajariladi.

### Oʻrnatishda boʻlishim shartmi?
Shart emas. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi. Lekin oiladan kimdir boʻlsa, yaxshi.

### Qishda oʻrnatasizlarmi?
Ob-havoga qarab. Yer muzlagan yoki qattiq yomgʻirli kunlarda oʻrnatish boshqa kunga koʻchiriladi.

### Chet elda boʻlsam, oʻrnatilganini qanday bilaman?
Oʻrnatilgach, foto va video hisobot yuboramiz. Uzoqdan buyurtma qanday boʻlishi — [Uzoqdan buyurtma](/uzoqdan-buyurtma) sahifasida.

Oʻrnatish kunini kelishish uchun ustaga qoʻngʻiroq qiling yoki Telegramga yozing — ish vaqtida (9:00–17:00) 1 soat ichida javob beramiz. Manzillarimiz — [Aloqa](/aloqa) sahifasida.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('eski-qabr-toshini-almashtirish', 'article', false, 18,
  $md$Eski qabr toshini qanday almashtirish mumkin?$md$,
  $md$Eski qabr toshini almashtirish: qachon taʼmirlash yetarli, ish bosqichlari, eski yozuvni yangi toshga xatosiz koʻchirish, demontaj narxi va uzoqdan buyurtma.$md$,
  $md$Qisqa javob: eski qabr toshini almashtirish uchun avval uning suratini ustaga yuborasiz — usta taʼmirlash yetarlimi yoki almashtirish kerakmi, aytadi. Almashtirish kerak boʻlsa, yangi tosh va yozuvlar kelishiladi, dizayn tasdiqlanadi, soʻng eski tosh olib tashlanib (demontaj), oʻrniga yangisi oʻrnatiladi. Eski toshni olib tashlash narxi alohida — usta oldindan aytadi.

Quyida — qachon almashtirish, qachon taʼmirlash toʻgʻri, ish qanday bosqichlarda oʻtadi va eski yozuvni yangi toshga qanday xatosiz koʻchirish mumkin.

## Almashtirish kerakmi yoki taʼmirlash yetarlimi
Har doim ham yangi tosh kerak emas. Baʼzi muammolar taʼmirlash bilan hal boʻladi:

- **Yozuvlar xiralashgan.** Agar tosh butun boʻlsa, xiralashgan yozuvlarni yangilash mumkin.
- **Tosh biroz qiyshaygan.** Usta suratni koʻrib, uni tiklash mumkinmi, aytadi.
- **Ifloslik va dogʻlar.** Koʻpincha toʻgʻri yuvish yetarli — [Qabr toshini qanday tozalash kerak?](/maqolalar/qabr-toshini-tozalash)

Almashtirish odatda bunday hollarda kerak boʻladi:

- tosh yorilgan, singan yoki boʻlaklari koʻchgan;
- marmar yoki boshqa yumshoq tosh yillar davomida yemirilib, yozuvlar oʻqilmay qolgan;
- tosh qattiq qiyshaygan va uni tiklab boʻlmaydi;
- oila kattaroq, portretli yoki boshqa toshdan yangi yodgorlik qoʻymoqchi.

Qaysi biri sizning holatingizga mos — usta toshni koʻrib aytadi.

## Almashtirish bosqichlari
1. **Surat yuboring.** Eski yodgorlikni har tomondan, yozuvlari koʻrinadigan qilib suratga oling va Telegramga yuboring. Usta holatini koʻrib, taʼmirlash yoki almashtirishni maslahat beradi.
2. **Yangi toshni tanlang.** Tayyor modellar — [katalogda](/katalog), oʻz dizayningizni [konstruktorda](/konstruktor) yigʻish mumkin. Tosh tanlash haqida — [Granit yoki marmar](/maqolalar/granit-yoki-marmar) va [Qora granit](/maqolalar/qora-granit-afzalliklari) maqolalarida.
3. **Yozuvlarni kelishing.** Eski toshdagi yozuvni yangi toshga koʻchirish — quyida alohida.
4. **Dizaynni tasdiqlang.** Ish faqat shundan keyin boshlanadi. Narxning 50 foizi oldindan toʻlanadi.
5. **Yangi tosh tayyorlanadi** — 2 kundan 20 kungacha.
6. **Eski tosh olib tashlanadi va yangisi oʻrnatiladi.** Eski poydevor mustahkam boʻlsa, qoladi; boʻlmasa, yangi beton poydevor quyiladi — buni usta joyida holatiga qarab hal qiladi.
7. **Hisobot.** Uzoqda boʻlsangiz, oʻrnatilgach foto va video hisobot yuboramiz.

## Eski yozuvni yangi toshga xatosiz koʻchirish
Yangi toshda xato boʻlmasligi uchun:

- **Eski yozuvni aniq suratga oling** — har bir qator oʻqiladigan boʻlsin.
- **Ism-sharif va sanalarni harfma-harf alohida yozib yuboring.** Eski toshda yozuv oʻchib ketgan yoki xato yozilgan boʻlishi mumkin, shuning uchun sanalarni hujjat boʻyicha tekshiring.
- **Nimani oʻzgartirmoqchi ekaningizni ayting.** Masalan, portret, oyat yoki xotira soʻzlari qoʻshish, yozuv rangini oʻzgartirish (boʻyalmagan, oq yoki oltin).
- **Portret** qoʻshmoqchi boʻlsangiz, asl va aniq surat yuboring — [Qabr toshiga portret qanday tushiriladi?](/maqolalar/portret-qanday-tushiriladi)

Dizaynni tasdiqlashdan oldin har bir harf va raqamni yana bir bor tekshiring.

## Almashtirishda koʻp uchraydigan xatolar
- **Joyni hisobga olmasdan kattaroq tosh tanlash.** Yangi tosh eskisidan katta boʻlsa, qabristondagi joyga va qoʻshni qabrlarga sigʻishini oldindan oʻylang. Shubha boʻlsa, joyning suratini ustaga yuboring.
- **Eski yozuvni tekshirmasdan koʻchirish.** Eski toshdagi xato yangi toshga ham oʻtib ketadi. Sanalar va ism-sharifni hujjat boʻyicha tekshiring.
- **Eskirgan toshning sababini hisobga olmaslik.** Agar eski marmar yodgorlik yemirilgan boʻlsa, yangisini uzoq yillarga chidamli va kam parvarish talab qiladigan granitdan tanlashni oʻylab koʻring.
- **Faqat tosh narxini soʻrash.** Almashtirishda demontaj, oʻrnatish va yetkazib berish ham bor — umumiy narxni oldindan bilib oling.

## Narxi nimadan iborat
- **Yangi tosh** — katalogdagi narxga tosh va yozuv (ism-sharif va sanalar) kiradi.
- **Eski toshni olib tashlash (demontaj)** — alohida, narxini usta toshni koʻrib aytadi.
- **Oʻrnatish** — 150 000 soʻmdan, aniq narx ish hajmiga qarab.
- **Portret, qoʻshimcha yozuvlar, vaza, plita va yetkazib berish** — alohida.

Barcha narxlar ish boshlanishidan oldin aytiladi. Narx qanday yigʻilishi — [Qabr toshi narxi nimaga bogʻliq?](/maqolalar/qabr-toshi-narxi) maqolasida, oʻrnatish qanday oʻtishi — [Qabr toshi qanday oʻrnatiladi?](/maqolalar/qabr-toshini-ornatish) maqolasida.

## Uzoqdan turib almashtirish
Koʻp oilalarda yaqinlar chet elda yoki boshqa shaharda yashaydi. Eski toshni almashtirish uchun kelish shart emas: suratni Telegramga yuborasiz, dizaynni Telegramda tasdiqlaysiz, oldindan toʻlovni karta orqali qilasiz va oʻrnatilgach foto va video hisobot olasiz. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi. Batafsil — [Uzoqdan buyurtma](/uzoqdan-buyurtma) sahifasida.

Eski yodgorlik suratini Telegramga yuboring yoki ustaga qoʻngʻiroq qiling — ish vaqtida (9:00–17:00) 1 soat ichida javob beramiz. Xizmatlarimiz haqida — [Xizmatlar](/xizmatlar) sahifasida.$md$)
on conflict (slug) do nothing;

do $chk$
begin
  if (select count(*) from site_pages where slug = 'qabr-toshi-buyurtma-qilish' and kind = 'article' and not visible and md5(title_uz) = '9d7e01180d34ce8b9c9c7d4cd3f0eeba' and md5(desc_uz) = 'd2f609e99cf05ddfd58882970538352e' and md5(body_uz) = '77e626f80c7f59b409a3788592830f20')
   + (select count(*) from site_pages where slug = 'qabr-toshini-ornatish' and kind = 'article' and not visible and md5(title_uz) = '48b17a03da5f34723af895cfd5afbb14' and md5(desc_uz) = 'cb55a18966ffc6c8ef925d8f79acad92' and md5(body_uz) = 'b6824f758c5af03fb4231b57195ac485')
   + (select count(*) from site_pages where slug = 'eski-qabr-toshini-almashtirish' and kind = 'article' and not visible and md5(title_uz) = '102de9481f624bb3cb4b1b29f0bb1673' and md5(desc_uz) = '1e633c8d42c78448f22d764b5c602b38' and md5(body_uz) = '1ab37c9c5cd2088793527f74c46bdb15') <> 3 then
    raise exception 'phase6_blog3_uz: natija md5 mos kelmadi — migratsiya bekor qilindi';
  end if;
end
$chk$;
