-- 20261218000009_phase5_batch3_uz.sql ni qaytarish.
-- 1) savollar: desc_uz va body_uz avvalgi holatiga (yangi matn md5 bilan tekshiriladi).
update site_pages
set desc_uz = $old$Qabr toshi narxi, tayyorlash muddati, oldindan toʻlov, oʻrnatish, uzoqdan buyurtma va portret haqidagi savollarga javoblar.$old$,
    body_uz = $old$## Qabr toshi qancha turadi?
Narx tosh, oʻlcham, shakl, gravirovka va portretga bogʻliq. Har bir modelning narxi [katalogda](/katalog) koʻrsatilgan. Oʻz variantingizni [kalkulyatorda](/kalkulyator) hisoblang yoki ustaga yozing.

## Yodgorlik necha kunda tayyor boʻladi?
Buyurtma va kelishuvga qarab 2 kundan 20 kungacha.

## Oldindan toʻlov qancha?
Narxning 50 foizi. Qolgan qismi kelishuvga koʻra toʻlanadi.

## Oʻrnatish qancha turadi?
150 000 soʻmdan boshlanadi.

## Chet eldaman. Uzoqdan buyurtma bersam boʻladimi?
Ha. Dizaynni Telegramda tasdiqlaysiz, karta orqali toʻlaysiz, oʻrnatilgach foto va video hisobot yuboramiz. [Batafsil](/uzoqdan-buyurtma)

## Qabristonni qanday topasizlar?
Qabriston nomi va moʻljallarni aytasiz — usta joyni oʻzi topadi.

## Portretni qanday qilasizlar?
Usta qoʻlda (urma usulida) gravirovka qiladi yoki rassom chizadi. Aniq va yorugʻ surat kerak. [Batafsil](/portret)

## Eski yodgorlikni yangisiga almashtirasizlarmi?
Ha, eski toshni olib tashlab, yangisini oʻrnatamiz. Eski yodgorlikni taʼmirlash va yozuvlarni yangilash ham mumkin.

## Boshqa viloyatlarga yetkazib berasizlarmi?
Ha, narxi masofaga qarab kelishiladi.

## Qaysi tosh yaxshi: granit yoki marmar?
Granit mustahkamroq va deyarli parvarish talab qilmaydi, marmar nafis koʻrinadi, lekin yumshoqroq. [Tosh turlari](/tosh-turlari)

## Buyurtmam qaysi bosqichda ekanini qanday bilaman?
[Buyurtmani kuzatish](/kuzatish) sahifasida buyurtma raqami va telefon raqamingizni kiriting.

## Padakolnik ham tayyorlaysizlarmi?
Ha, granit, marmar va zarbanddan. Narxini [padakolnik sahifasida](/padakolnik) hisoblang.

## Ustaxonalaringiz qayerda?
Doʻstlik tumanida (avtoshoxbekat hududida) va Jizzax shahrida (Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida). Ish vaqti 9:00–17:00.$old$,
    updated_at = now()
where slug = 'savollar' and md5(body_uz) = 'ee33677c3a6045e86237eea4cd59db8d';

-- 2) kalkulyator, padakolnik yozuvlari migratsiyadan oldin bazada yo'q edi — o'chiriladi.
delete from site_pages where slug in ('kalkulyator', 'padakolnik');
