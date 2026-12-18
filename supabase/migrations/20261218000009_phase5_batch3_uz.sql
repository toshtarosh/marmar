-- 5-bosqich, 3-to'plam (o'zbekcha): Savollar sahifasi yangi matni + kalkulyator va padakolnik sahifalari uchun matn.
-- Foydalanuvchi 2026-12-18 da tasdiqlagan.
-- 1) savollar: faqat desc_uz va body_uz; eski qiymatlar md5 bilan tekshiriladi (boshqacha bo'lsa hech narsa yangilanmaydi).
--    Ruscha maydonlar o'zgarmaydi.
-- 2) kalkulyator, padakolnik: yangi yozuvlar YASHIRIN (visible = false) qo'shiladi; ular vosita ostida chiqadi,
--    buni ko'rsatadigan kod (5-bosqich PR) jonli saytga chiqqach yoqiladi. Slug band bo'lsa — hech narsa qilinmaydi.
-- Qaytarish: supabase/rollback/20261218_phase5_batch3_rollback.sql

update site_pages
set desc_uz = $md$Qabr toshi narxi va unga nimalar kirishi, tayyorlash muddati, toʻlov, oʻrnatish, portret va yozuvlar, uzoqdan buyurtma va padakolnik haqida savollarga javoblar.$md$,
    body_uz = $md$## Qabr toshi qancha turadi?
Narx tosh turi, oʻlcham, shakl, portret va yozuvlar hajmiga bogʻliq. Tayyor modellar narxi [katalogda](/katalog) koʻrsatilgan, model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi. Oʻz variantingizni [kalkulyatorda](/kalkulyator) taxminan hisoblang yoki ustaga yozing. Batafsil — [Narx, muddat va toʻlov](/shartlar).

## Yodgorlik necha kunda tayyor boʻladi?
Buyurtma va kelishuvga qarab 2 kundan 20 kungacha. Aniq muddatni usta buyurtmani kelishishda aytadi. Ish siz dizaynni maʼqullaganingizdan keyin boshlanadi.

## Oldindan toʻlov qancha va qanday toʻlanadi?
Buyurtma berishda narxning 50 foizi toʻlanadi, qolgan qismi — kelishuvga koʻra. Ustaxonada naqd pul, Click yoki Payme orqali, uzoqdan buyurtmada esa karta orqali toʻlash mumkin.

## Oʻrnatish qancha turadi?
Oʻrnatish narxi 150 000 soʻmdan boshlanadi, aniq narx buyurtmaga qarab kelishiladi. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi.

## Chet eldaman. Uzoqdan buyurtma bersam boʻladimi?
Ha. Telegram yoki telefon orqali bogʻlanasiz, dizaynni Telegramda koʻrib tasdiqlaysiz, oldindan toʻlovni karta orqali qilasiz. Yodgorlik oʻrnatilgach, foto va video hisobot yuboramiz. [Uzoqdan buyurtma haqida batafsil](/uzoqdan-buyurtma)

## Narxga nimalar kiradi?
Katalogdagi model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi. Portret, oʻrnatish, yetkazib berish hamda gul tuvak (vaza) va yashik (plita) kabi qoʻshimchalar alohida hisoblanadi. Ularning narxi ish boshlanishidan oldin aytiladi.

## Ishni boshlashdan oldin dizaynni koʻrsatasizlarmi?
Ha. Shakl, tosh, yozuvlar va portret joylashuvi dizaynda koʻrsatiladi. Ish faqat siz maʼqullaganingizdan keyin boshlanadi. Oʻz variantingizni [konstruktorda](/konstruktor) ham yigʻib koʻrishingiz mumkin.

## Tayyor yodgorliklarni koʻrib tanlasa boʻladimi?
Ha. Doʻstlik tumanidagi va Jizzax shahridagi ikkala ustaxonada tayyor yodgorliklar va tosh namunalarini koʻrib tanlash mumkin. Ish vaqti — har kuni 9:00–17:00.

## Qaysi tosh yaxshi: granit yoki marmar?
Granit qattiq va zich, namni deyarli shimmaydi va deyarli parvarish talab qilmaydi; portret uchun qora granit eng mos. Marmar nafis koʻrinadi, lekin yumshoqroq va muntazam parvarishni talab qiladi. Granitni Hindiston va Ukrainadan keltiramiz. [Tosh turlari](/tosh-turlari)

## Portretni qanday qilasizlar?
Usta portretni qoʻlda, urma usulida — maxsus asbob bilan nuqtama-nuqta urib oʻyadi yoki rassom toshga chizadi. Qora granitda tasvir ayniqsa aniq chiqadi. Qaysi usul mosroq ekanini usta suratni koʻrib maslahat beradi. [Portret va yozuv gravirovkasi](/portret)

## Portret uchun qanday surat kerak?
Aniq va yorugʻ surat, yuz toʻliq va yaxshi koʻrinsin. Asl suratni yuboring: Telegramda «fayl» sifatida yuborsangiz, sifati pasaymaydi. Eski yoki xira surat boʻlsa ham yuboring — usta koʻrib, nima qilish mumkinligini aytadi.

## Toshga qanday yozuvlar yozasizlar?
Ism-sharif va sanalar, arabcha yozuvlar (Bismilloh, oyatlar va duolar), xotira soʻzlari, shuningdek hilol va yulduz, gul va boshqa naqshlar. Ism-sharifni harfma-harf yozib yuboring — xato chiqmasligi uchun shunday qilish eng ishonchli.

## Qabristonni qanday topasizlar?
Qabriston nomi, tuman va moʻljallarni aytasiz — usta joyni oʻzi topadi. Bu ayniqsa uzoqda yashaydigan oilalar uchun qulay.

## Qishda ham oʻrnatasizlarmi?
Oʻrnatish ob-havoga qarab: yer muzlagan yoki qattiq yomgʻirli kunlarda oʻrnatish boshqa kunga koʻchiriladi.

## Eski yodgorlikni yangisiga almashtirasizlarmi?
Ha, eski toshni olib tashlab, oʻrniga yangisini oʻrnatamiz. Eski yodgorlikni taʼmirlash va xiralashgan yozuvlarni yangilash ham mumkin. [Xizmatlar](/xizmatlar)

## Boshqa viloyatlarga yetkazib berasizlarmi?
Ha. Jizzax viloyatining barcha tumanlariga va boshqa viloyatlarga yetkazib beramiz, narxi masofaga qarab kelishiladi.

## Buyurtmam qaysi bosqichda ekanini qanday bilaman?
[Buyurtmani kuzatish](/kuzatish) sahifasida buyurtma raqami va telefon raqamingizni kiriting.

## Padakolnik ham tayyorlaysizlarmi?
Ha, granit, marmar va zarbanddan — toʻgʻri, yumaloq yoki faska (qiya) qirrali. Padakolnik odatda 1 kunda tayyor boʻladi. Oʻlchamlarni oʻzingiz olasiz; taxminiy narxni [padakolnik sahifasida](/padakolnik) hisoblang.

## Ustaxonalaringiz qayerda?
Doʻstlik tumanida (avtoshoxbekat hududida) va Jizzax shahrida (Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida, moʻljal: Gʻani hoji somsaxonasi). Ikkalasi ham har kuni 9:00–17:00 ishlaydi.

## Qanday bogʻlansam boʻladi?
Qoʻngʻiroq qiling yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) ga yozing — ish vaqtida 1 soat ichida javob beramiz. Buyurtmani [onlayn](/buyurtma) ham qoldirishingiz mumkin.$md$,
    updated_at = now()
where slug = 'savollar' and md5(body_uz) = 'ab47d960eb31afe8da4db6812d587c41' and md5(desc_uz) = '11790c19ea738b804d6049456a83a2e4';

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('kalkulyator', 'page', false, 24,
  $md$Narx kalkulyatori$md$, '',
  $md$## Kalkulyator qanday ishlaydi
1. **Modelni tanlang.** Roʻyxatda narxi koʻrsatilgan tayyor modellar bor. Kerakli model boʻlmasa, «Boshqa / individual»ni tanlang — uning narxi kelishiladi.
2. **Sonini belgilang.** Bir nechta bir xil yodgorlik kerak boʻlsa, sonini koʻrsating.
3. **Qoʻshimchalarni qoʻshing.** Masalan, gul tuvak (vaza), yashik (plita), portret gravirovkasi va oʻrnatish. Narxi koʻrsatilmagan qoʻshimchalar «kelishiladi» deb belgilanadi.
4. **Natijani yuboring.** «Shu hisob bilan ariza qoldirish» tugmasi tanlovingizni buyurtma formasiga oʻtkazadi — usta siz bilan bogʻlanadi.

## Hisob nimani koʻrsatadi
Kalkulyator koʻrsatgan narx — taxminiy. Aniq narxni oʻlcham, tosh va ish hajmini kelishgach usta aytadi. Katalogdagi model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi. Yakuniy narxga portret, qoʻshimcha yozuvlar va naqshlar, oʻrnatish hamda yetkazib berish masofasi taʼsir qiladi. Batafsil — [Narx, muddat va toʻlov](/shartlar).

## Katalogda yoʻq dizayn kerak boʻlsa
Oʻzingiz oʻylagan shakl, tosh rangi va yozuvlarni [konstruktorda](/konstruktor) yigʻib koʻring yoki ustaga yozing. Narxni usta dizaynni koʻrib aytadi. Tayyor modellarni rasmlari va oʻlchamlari bilan [katalogda](/katalog) koʻrishingiz mumkin.

## Keyingi qadam
Narx maʼqul boʻlsa, ariza qoldiring yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) orqali yozing — ish vaqtida 1 soat ichida javob beramiz. Oldindan toʻlov — narxning 50 foizi, tayyorlash — buyurtma va kelishuvga qarab 2 kundan 20 kungacha. Ish dizaynni maʼqullaganingizdan keyin boshlanadi.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('padakolnik', 'page', false, 25,
  $md$Padakolnik (deraza tokchasi)$md$, '',
  $md$Padakolnik — tabiiy toshdan tayyorlangan deraza tokchasi. Uni granit, marmar va zarbanddan oʻz ustaxonamizda oʻlchamingiz boʻyicha kesamiz va sayqallaymiz.

## Qaysi tosh mos
- **Granit** — juda qattiq va zich tosh: namni deyarli shimmaydi, tirnalish va urilishga chidamli. Ranglari: qora, kulrang, qizil.
- **Marmar** — chiroyli tomirli, nafis tosh. Ranglari: oq, kulrang, bej. Granitga qaraganda yumshoqroq: kislotali va kuchli kimyoviy tozalash vositalaridan saqlash kerak.
- **Zarband** — och rangli tabiiy tosh: oq, sargʻish, kulrang.

Farqlari batafsil — [Tosh turlari](/tosh-turlari) sahifasida.

## Qirra shakli
- **Toʻgʻri** — chet toʻgʻri burchak ostida kesiladi.
- **Yumaloq** — old cheti silliq aylantiriladi.
- **Faska** — old chetning yuqori qirrasi qiya kesiladi.

## Qanday oʻlchash kerak
Oʻlchamlarni oʻzingiz olasiz, santimetrda:
1. **Uzunligi** — deraza oʻyigʻining eni va har ikki chetiga 5 sm dan.
2. **Eni** — romdan devor tekisligigacha boʻlgan masofa va xona tomonga 3–5 sm chiqish.
3. Har bir derazani alohida oʻlchang. Bir xil oʻlchamdagi derazalar boʻlsa, kalkulyatorda sonini belgilang.

Aniq oʻlchamni usta tekshiradi.

## Narx qanday hisoblanadi
1 metr narxi tosh turi va padakolnik eniga qarab belgilanadi. Kalkulyator har bir oʻlcham uchun narxni va jami summani koʻrsatadi; narxi koʻrsatilmagan variantlar uchun narx kelishiladi. Bu narx taxminiy: aniq narxni usta oʻlchamlarni koʻrib aytadi.

## Muddat va buyurtma
Padakolnik odatda 1 kunda tayyor boʻladi. Oʻlchamlarni kiritib, «Shu oʻlchamlar bilan ariza qoldirish» tugmasini bosing — usta siz bilan bogʻlanadi. Savollar boʻlsa, qoʻngʻiroq qiling yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) ga yozing.$md$)
on conflict (slug) do nothing;
