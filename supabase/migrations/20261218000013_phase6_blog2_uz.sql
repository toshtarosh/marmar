-- 6-bosqich (blog), 2-to'plam (o'zbekcha): 3 ta yangi maqola (3, 4, 5-mavzular) + Portret va Xizmatlar sahifalariga lazer usuli.
-- Foydalanuvchi 2026-12-18 da tasdiqlagan. Maqolalar YASHIRIN (visible=false) yoziladi: ruscha tarjima tasdiqlangach
-- ikkala til birga ochiladi (o'shanda created_at = ochilgan kun, sahifalarga maqola havolasi qo'shiladi).
-- Sahifalar: faqat body_uz; eski qiymat md5 bilan tekshiriladi (admin'da tahrirlangan bo'lsa yangilanmaydi).
-- Qaytarish: supabase/rollback/20261218_phase6_blog2_rollback.sql

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('qora-granit-afzalliklari', 'article', false, 13,
  $md$Qora granit qabr toshi: afzalliklari va kamchiliklari$md$,
  $md$Nega portretli qabr toshi uchun koʻpincha qora granit tanlanadi: chidamlilik, aniq portret, oson parvarish. Kamchiliklari va sifatli toshni tanlash.$md$,
  $md$Qisqa javob: qora granit — portret va yozuvlar eng aniq koʻrinadigan, ochiq havoda oʻn yillar davomida rangi va sayqalini yoʻqotmaydigan, kam parvarish talab qiladigan tosh. Shuning uchun portretli yodgorliklar koʻpincha qora granitdan tayyorlanadi. Uning kamchiliklari ham bor, lekin ular kichik va oldindan bilib qoʻyilsa, muammo tugʻdirmaydi.

Quyida — qora granitning asosiy afzalliklari, kamchiliklari va sifatli toshni qanday tanish mumkinligi.

## 1. Portret va yozuv eng aniq koʻrinadi
Bu qora granitning eng katta afzalligi. Sayqallangan qora granitga oʻyilgan har qanday chiziq och kulrang boʻlib chiqadi va qora fonda yaqqol ajralib turadi. Boshqa toshlarda bunday qarama-qarshilik boʻlmaydi: kulrang yoki qizil granitda oʻyilgan joy fonga yaqinroq koʻrinadi, och rangli marmarda esa deyarli koʻrinmaydi.

Shu sababli qora granitda nozik tasvir — yuzdagi soya, koʻz qarashi, soch tolalari — ham yaxshi chiqadi. Ustalarimiz portretni uch usulda tushiradi: qoʻlda (urma usulida) oʻyadi, lazer stanokda tushiradi yoki rassom maxsus boʻyoq bilan chizadi. Har bir usul qanday ishlashi — [Qabr toshiga portret qanday tushiriladi?](/maqolalar/portret-qanday-tushiriladi) maqolasida.

Oʻyilgan yozuv va naqshlarni boʻyamasdan, tabiiy och rangda qoldirish yoki oq yoxud oltin rangga boʻyash mumkin — buni oʻzingiz tanlaysiz. Boʻyalmagan yozuv sodda va qatʼiy koʻrinadi, oltin rangli yozuv esa qora fonda tantanali koʻrinish beradi.

## 2. Ochiq havoga chidamli
Granit — juda qattiq va zich tabiiy tosh. U namni deyarli shimmaydi, shuning uchun yozgi jazirama, qishki sovuq va muzlash unga deyarli taʼsir qilmaydi. Sifatli sayqallangan qora granit yuzasi oʻn yillardan keyin ham yaltirab turadi.

Granitning marmardan farqi — qattiqligi, namga va kislotaga munosabati — [Granit yoki marmar](/maqolalar/granit-yoki-marmar) maqolasida batafsil yozilgan.

## 3. Rangi oʻchmaydi
Qora rang — boʻyoq emas, toshni tashkil etgan minerallarning tabiiy rangi. Shuning uchun tabiiy qora granit quyosh ostida oqarib ketmaydi va yillar oʻtib ham bir xil rangda qoladi. (Boʻyalgan sifatsiz tosh bundan mustasno — u haqda quyida.)

## 4. Parvarishi oson
Sayqallangan qora granit kirni oʻziga deyarli yuqtirmaydi. Uni vaqti-vaqti bilan toza suv va yumshoq latta bilan yuvib turish kifoya: maxsus vositalar, moylash yoki qayta boʻyash kerak emas. Toʻgʻri tozalash tartibi — [Qabr toshini qanday tozalash kerak?](/maqolalar/qabr-toshini-tozalash) maqolasida.

Bu ayniqsa yaqinlari uzoqda yashaydigan yoki qabristonga kamdan-kam boradigan oilalar uchun muhim.

## Kamchiliklari — oldindan bilib qoʻying
- **Chang va suv izlari koʻrinadi.** Yaltiroq qora yuzada chang va qurigan suv tomchilarining oq izlari och rangli toshga qaraganda koʻproq koʻzga tashlanadi. Yechimi oddiy: yuvgandan keyin toshni quruq yumshoq latta bilan artib qoʻying.
- **Quyoshda qiziydi.** Yozda qora tosh yuzasi qattiq qiziydi. Bu toshning oʻziga zarar qilmaydi, lekin issiqda yuvilsa, suv tez qurib, iz qoldiradi — shuning uchun yozda toshni ertalab yoki kechqurun yuving.
- **Tirnalish koʻzga tashlanadi.** Sayqallangan qora yuzadagi tirnalish yaqqol koʻrinadi. Shuning uchun temir choʻtka, abraziv kukun va qattiq qirgʻich ishlatmang.
- **Boʻyalgan yozuvlar yillar oʻtib xiralashishi mumkin.** Toshning oʻzi rangini yoʻqotmaydi, lekin harflarga surtilgan boʻyoq quyosh va yomgʻirdan yillar oʻtib xiralashishi mumkin. Bunday holda xiralashgan yozuvlarni yangilaymiz — [Xizmatlar](/xizmatlar) sahifasida.

## Sifatli qora granitni qanday tanish mumkin
Tosh tanlaganda quyidagilarga eʼtibor bering:

1. **Rangi bir tekis.** Ayniqsa portret tushadigan joyda och dogʻlar va kulrang tomirlar boʻlmasligi kerak — ular tasvirga xalaqit beradi.
2. **Sayqali oynadek.** Sayqallangan yuzaga qiya qarab koʻring: narsalarning aksi aniq va buzilmasdan koʻrinsa, sayqal sifatli. Xira yoki toʻlqinsimon joylar boʻlmasin.
3. **Yoriq va uchgan joylar yoʻq.** Toshning chetlari va burchaklarini koʻzdan kechiring.
4. **Tosh boʻyalmagan.** Baʼzan sifatsiz tosh qoraroq koʻrinishi uchun boʻyaladi yoki moylanadi — bunday tosh vaqt oʻtib kulranglashadi. Toshning koʻrinmaydigan joyini atseton tekkizilgan oq latta bilan ishqalab koʻring: latta qorayib qolsa, tosh boʻyalgan boʻlishi mumkin.

## Bizdagi qora granit
Qora granitni Hindiston va Ukrainadan keltiramiz. Katalogdagi tayyor modellarimiz qora granitdan (narxlar 2026-yil dekabr holatiga):

- **GRANIT 100/50** (oʻlchami 100/50/2) — 2 200 000 soʻm
- **GRANIT 120/60** (oʻlchami 120/60/2) — 2 800 000 soʻm

Narxga tosh va yozuv (ism-sharif va sanalar) kiradi. Portret, oʻrnatish, yetkazib berish, vaza va plita alohida hisoblanadi. Barcha modellar — [katalogda](/katalog/granit), narx qanday yigʻilishi — [Qabr toshi narxi nimaga bogʻliq?](/maqolalar/qabr-toshi-narxi) maqolasida.

Ikkala filialimizda — Doʻstlik va Jizzaxda — tosh namunalari bor: rang va sayqalni oʻz koʻzingiz bilan koʻrib, solishtirishingiz mumkin. Manzillar — [Aloqa](/aloqa) sahifasida.

## Qora granit kimga mos
- Yodgorlik portretli boʻlsa — **qora granit** eng aniq natija beradi.
- Qabristonga kam borilsa yoki chet elda yashasangiz — kam parvarish talab qiladigan **qora granit** qulay. Uzoqdan qanday buyurtma berish — [Uzoqdan buyurtma](/uzoqdan-buyurtma) sahifasida.
- Och rangli, yengil koʻrinish yoqsa — kulrang granit yoki marmarni koʻrib chiqing: [Tosh turlari](/tosh-turlari).

Savolingiz boʻlsa, ustaga qoʻngʻiroq qiling yoki Telegramga yozing — ish vaqtida (9:00–17:00) 1 soat ichida javob beramiz. Taxminiy narxni [kalkulyatorda](/kalkulyator) hisoblashingiz mumkin.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('portret-qanday-tushiriladi', 'article', false, 14,
  $md$Qabr toshiga portret qanday tushiriladi?$md$,
  $md$Qabr toshiga portret tushirishning uch usuli: qoʻlda urma gravirovka, lazer va rassom chizgan portret. Farqlari, suratga talablar va buyurtma bosqichlari.$md$,
  $md$Qisqa javob: portret toshga uch usulda tushiriladi — usta uni maxsus asbob bilan qoʻlda, nuqtama-nuqta oʻyadi (urma usuli), lazer stanok suratni toshga mayda nuqtalar bilan tushiradi yoki rassom maxsus boʻyoq bilan chizadi. Uchala usulda ham eng aniq natija sayqallangan qora granitda chiqadi. Qaysi usul mos kelishini surat va siz xohlagan koʻrinish belgilaydi — buni usta suratni koʻrib maslahat beradi.

Quyida — har bir usul qanday bajarilishi, ularning farqi, suratga talablar va buyurtma bosqichlari.

## Nega portret qora granitga tushiriladi
Qora granit sayqallanganda yuzasi qop-qora va yaltiroq boʻladi. Sayqal qatlami buzilgan har qanday nuqta esa och kulrang boʻlib qoladi. Oʻyma portret ana shu qarama-qarshilikdan hosil boʻladi: nuqtalar zich joy yorugʻ, siyrak joy esa soyadek koʻrinadi. Rassom chizgan oq-qora portret ham qora fonda aniq koʻrinadi.

Qora granitning boshqa afzalliklari — [Qora granit qabr toshi: afzalliklari va kamchiliklari](/maqolalar/qora-granit-afzalliklari) maqolasida.

## 1-usul: qoʻlda, urma usulida gravirovka
Bu — eng anʼanaviy usul. Avval portretning oʻlchami va toshdagi joyi belgilanadi. Soʻng usta maxsus qattiq uchli asbob bilan tosh yuzasiga mayda zarbalar beradi: har bir zarba sayqalni buzib, och nuqta qoldiradi. Yorugʻ joylarda nuqtalar zich, soya joylarda siyrak boʻladi. Usta suratga qarab, yuzning har bir qismini qadam-baqadam ishlaydi — bu ish shoshilishni koʻtarmaydi.

- **Natija:** tasvir toshning oʻziga oʻyiladi, shuning uchun yuvilmaydi va oʻchmaydi.
- **Koʻrinishi:** jonli, qoʻl ishi seziladigan tasvir. Har bir portret qoʻlda ishlangani uchun takrorlanmas boʻladi.

## 2-usul: lazer gravirovka
Bu usulda surat avval kompyuterda lazer uchun tayyorlanadi va dizayn sifatida sizga koʻrsatiladi. Tasdiqlaganingizdan keyin lazer stanok tasvirni tosh yuzasiga juda mayda nuqtalar bilan tushiradi: nur tekkan joyda sayqal oʻzgarib, och rangga kiradi.

- **Natija:** suratdagi mayda detallar aniq takrorlanadi. Lazerda yozuv va naqshlar ham tushiriladi — kichik harflar va murakkab naqshlar uchun qulay.
- **Eʼtibor bering:** lazer tosh yuzasining yupqa qatlamida ishlaydi, shuning uchun bu usulda toshning sifati — zichligi va sayqali — ayniqsa muhim.

## 3-usul: rassom chizgan portret
Rassom portretni toshga maxsus boʻyoq bilan, qoʻlda chizadi. Tasvir oq-qora boʻladi va moʻyqalamda chizilgan rasmdek badiiy koʻrinish beradi. Natija rassomning mahoratiga bogʻliq: u suratdagi yuz ifodasini oʻz qoʻli bilan qayta yaratadi.

- **Eʼtibor bering:** bu portret tosh yuzasidagi boʻyoq qatlamidan iborat. Uni ishqalamaslik, qattiq choʻtka va kimyoviy vositalardan ayniqsa saqlash kerak — faqat toza suv va yumshoq latta.

## Uch usulning farqi qisqacha
- **Qanday hosil boʻladi:** urma usulida tosh qoʻlda oʻyiladi; lazerda stanok oʻyadi; rassom boʻyoq bilan chizadi.
- **Koʻrinishi:** urma — jonli qoʻl ishi; lazer — suratga yaqin, mayda detallar bilan; rassom — badiiy, rasmga oʻxshash.
- **Parvarishi:** oʻyma portretni (urma va lazer) toza suv bilan yuvish mumkin, faqat abraziv vositalarsiz; rassom chizgan portretni faqat ohista, ishqalamasdan yuvish kerak.
- **Narx va vaqt:** usul, oʻlcham va murakkablikka bogʻliq — aniq narxni usta suratni koʻrib aytadi.

## Qaysi usulni tanlash kerak
Bitta «eng yaxshi» usul yoʻq — tanlov uch narsaga bogʻliq:

1. **Surat sifati.** Lazer suratni aniq takrorlaydi: surat qanchalik tiniq boʻlsa, natija shunchalik yaxshi. Surat eski yoki xira boʻlsa, qaysi usul yaxshiroq natija berishini usta suratni koʻrib aytadi.
2. **Siz xohlagan koʻrinish.** Qoʻl ishi, suratga yaqin aniqlik yoki badiiy rasm — buni oila oʻzi hal qiladi.
3. **Narx.** Usullar narxi har xil — usta har biri uchun narxni oldindan aytadi, siz solishtirib tanlaysiz.

## Portret uchun surat: nimaga eʼtibor berish kerak
Natijaning yarmi suratga bogʻliq. Shuning uchun:

- **Yuz aniq va yorugʻ boʻlsin.** Yuz toʻliq koʻrinadigan, soya tushmagan, iloji boricha yaqin plandagi surat eng yaxshisi.
- **Asl suratni yuboring.** Skrinshot yoki bir necha marta qayta yuborilgan surat sifatini yoʻqotadi. Telegramda suratni «fayl» sifatida yuborsangiz, sifati pasaymaydi.
- **Filtrsiz surat.** Yuzni «chiroyli qiluvchi» filtr va ilovalardan oʻtgan surat yuz ifodasini oʻzgartiradi — oddiy suratni yuboring.
- **Qogʻozdagi eski surat** boʻlsa, uni yorugʻ joyda, yaltiramaydigan qilib, toʻgʻridan suratga oling.
- **Bir nechta surat yuboring.** Usta eng mosini tanlashga yordam beradi. Guruh suratidagi odamni ham yuborishingiz mumkin — usta koʻrib, undan portret chiqarish mumkinmi, aytadi.

## Buyurtma bosqichlari
1. Surat va yozuv matnini [Telegram (@toshtarosh)](https://t.me/toshtarosh) orqali yuborasiz yoki [buyurtma formasiga](/buyurtma) biriktirasiz.
2. Usta suratni koʻrib, usul, oʻlcham va joylashuvni taklif qiladi va narxni aytadi.
3. Dizaynni tasdiqlaysiz — ish faqat shundan keyin boshlanadi. Buyurtmada narxning 50 foizi oldindan toʻlanadi.
4. Portret va yozuv toshga tushiriladi, yodgorlik tayyorlanadi va oʻrnatiladi. Butun buyurtma 2 kundan 20 kungacha tayyor boʻladi.

Chet elda yoki boshqa shaharda boʻlsangiz, hammasini masofadan kelishamiz va oʻrnatilgach foto va video hisobot yuboramiz — [Uzoqdan buyurtma](/uzoqdan-buyurtma). Yuborgan suratlaringiz faqat buyurtmani bajarish uchun ishlatiladi — [Maxfiylik siyosati](/maxfiylik).

## Narxi
Katalogdagi model narxiga tosh va yozuv (ism-sharif va sanalar) kiradi, portret esa alohida hisoblanadi. Portret narxi usul, oʻlcham va murakkablikka bogʻliq. Batafsil — [Portret va yozuv gravirovkasi](/portret) sahifasida, narx qanday yigʻilishi — [Qabr toshi narxi nimaga bogʻliq?](/maqolalar/qabr-toshi-narxi) maqolasida. Yodgorlikning umumiy taxminiy narxini [kalkulyatorda](/kalkulyator) hisoblashingiz mumkin.

## Portretni qanday saqlash kerak
Oʻyma portret toshning oʻzida, shuning uchun tosh bilan birga uzoq yashaydi. Faqat uni abraziv kukun, temir choʻtka va qirgʻich bilan tozalamang. Rassom chizgan portretni esa faqat toza suv va yumshoq latta bilan, ishqalamasdan arting. Toʻgʻri tozalash tartibi — [Qabr toshini qanday tozalash kerak?](/maqolalar/qabr-toshini-tozalash) maqolasida.$md$)
on conflict (slug) do nothing;

insert into site_pages (slug, kind, visible, sort, title_uz, desc_uz, body_uz)
values ('qabr-toshini-tozalash', 'article', false, 15,
  $md$Qabr toshini qanday tozalash kerak?$md$,
  $md$Qabr toshini toʻgʻri tozalash: kerakli vositalar, bosqichma-bosqich yuvish, qush axlati, oq dogʻ, mox va zangni ketkazish, nimalarni ishlatib boʻlmaydi.$md$,
  $md$Qisqa javob: qabr toshini **toza suv, yumshoq latta yoki gubka va kerak boʻlsa oz miqdorda yumshoq sovun** bilan tozalang, soʻng yaxshilab chayib, quruq latta bilan arting. Kislota, xlorli oqartiruvchi, abraziv kukun va temir choʻtka ishlatmang — ular sayqalni, boʻyalgan yozuv va portretni buzadi.

Quyida — oʻzingiz bilan nima olib borish, toshni qanday tartibda yuvish va har xil dogʻlar bilan nima qilish kerakligi. Yodgorlikni uzoq yillar saqlash (oʻrnatish, poydevor, mavsumiy tekshiruv) haqida — [Granit yodgorlikni uzoq yillar qanday saqlash mumkin?](/maqolalar/yodgorlikni-parvarish-qilish) maqolasida.

## Oʻzingiz bilan nima olib borish kerak
- **Toza suv** — qabristonda suv boʻlmasligi mumkin, shuning uchun bir nechta katta idishda olib boring.
- **2–3 ta yumshoq latta** (mikrofibra latta yaxshi) va yumshoq gubka.
- **Yumshoq neylon choʻtka** va harflar orasi uchun yumshoq tish choʻtkasi.
- **Oz miqdorda yumshoq sovun** yoki idish yuvish vositasi — kislotasiz va xlorsiz.
- **Plastik yoki yogʻoch kurakcha** — qotgan kirni koʻchirish uchun.
- **Qoʻlqop.**

## Bosqichma-bosqich tozalash
1. **Avval koʻzdan kechiring.** Yoriq, koʻchgan qism yoki koʻchayotgan boʻyoq boʻlsa, u joyni ishqalamang — ustaga suratini yuborib, maslahat soʻrang.
2. **Quruq kirni olib tashlang.** Barg, shox-shabba va yirik kirni qoʻl yoki yumshoq choʻtka bilan oling. Qumli changni quruq latta bilan ishqalamang: qum zarralari sayqalni tirnaydi.
3. **Toshni butunlay hoʻllang.** Ustidan toza suv quyib, bir necha daqiqa kuting — qotgan kir yumshaydi.
4. **Yuving.** Yumshoq gubka va sovunli suv bilan yuqoridan pastga qarab yuving. Harflar va naqshlar orasini yumshoq tish choʻtkasi bilan tozalang. Boʻyalgan yozuvlar va rassom chizgan portretni ishqalamang — ularni faqat hoʻl latta bilan ohista arting.
5. **Yaxshilab chaying.** Sovun qoldigʻi yuzada xira parda qoldiradi, shuning uchun toshni toza suv bilan bir necha marta chaying.
6. **Quruq latta bilan arting.** Suv oʻz-oʻzidan qurisa, ayniqsa qora granitda oq izlar qoladi.

Plita va vazani ham shu tartibda tozalang: vaza ichidagi eski suv va qurigan gullarni olib tashlang.

## Har xil dogʻlar bilan nima qilish kerak
### Qush axlati
Qotgan axlatni qirmang. Ustiga hoʻl latta qoʻyib, 10–15 daqiqa kuting, yumshagach latta bilan oling. Uni uzoq qoldirmang: marmarda dogʻ qoldirishi mumkin.

### Oq dogʻlar (suv izi, ohak)
Gul sugʻorganda yoki yomgʻirdan keyin tosh ustida qurigan suv oq iz qoldiradi — bu suvdagi tuzlar. Koʻpincha ular toza suv va yumshoq latta bilan ketadi. Ketmasa, tosh uchun moʻljallangan kislotasiz (neytral) tozalovchi vosita ishlating. Sirka, limon yoki ohak dogʻiga qarshi maishiy vositalarni ishlatmang — ular kislotali. Gul sugʻorganda suv toshga sachrasa, darhol artib qoʻying.

### Mox va lishaynik
Soya va nam joyda tosh ustida yashil yoki kulrang dogʻlar paydo boʻlishi mumkin. Toshni yaxshilab hoʻllab, yumshoq neylon choʻtka bilan ohista tozalang. Bir urinishda ketmasa, keyingi safar takrorlang. Qirgʻich va temir choʻtka ishlatmang.

### Zang dogʻi
Temir panjara yoki metall buyumlardan oqib tushgan zang toshda qoʻngʻir dogʻ qoldiradi. Zangga qarshi maishiy vositalar odatda kislotali boʻladi va sayqalni, marmarni esa albatta buzadi. Shuning uchun zang dogʻini oʻzingiz kimyoviy vosita bilan ketkazishga urinmang — avval ustadan maslahat soʻrang. Oldini olish uchun metall buyumlarni tosh ustida qoldirmang.

### Daraxt shirasi va barg dogʻlari
Toshni hoʻllab, sovunli suv va yumshoq gubka bilan yuving. Qotib qolgan shirani plastik kurakcha bilan ohista koʻchiring.

## Nimalarni ishlatib boʻlmaydi
- **Sirka, limon, gazli ichimliklar** kabi «xalq usullari» — kislotali: marmarni yemiradi, granit sayqalini xiralashtirishi mumkin.
- **Xlorli oqartiruvchilar** — toshda dogʻ va tuz izlari qoldirishi mumkin.
- **Abraziv kukun, qum, tuz** va **gubkaning qattiq (yashil) tomoni** — yuzani tirnaydi.
- **Temir choʻtka, pichoq, metall qirgʻich** — sayqalni tirnaydi. Tirnalgan sayqalni uyda tozalash bilan qaytarib boʻlmaydi.
- **Yuqori bosimli suv** — tosh va plita orasidagi choklarni yuvadi, boʻyoqni koʻchiradi.

## Qachon va qanchalik tez-tez tozalash kerak
- **Har borganda** — barg va changni olib tashlab, hoʻl latta bilan artish yetarli.
- **Yiliga 1–2 marta** — yuqoridagi tartibda toʻliq yuvish, ayniqsa qishdan keyin. Koʻp oilalar hayit oldidan qabrlarni ziyorat qilib, obodonlashtiradi — toʻliq tozalash uchun ham qulay payt.
- **Yozda** toshni jaziramada yuvmang: qizigan toshda suv tez qurib, iz qoldiradi. Ertalab yoki kechqurun yuving.
- **Qishda** sovuqda yuvmang: suv yoriq va choklarga kirib muzlaydi.

## Granit va marmar: tozalashdagi farq
- **Granit** zich va qattiq — sovunli suvga bemalol chidaydi. Faqat sayqalni abraziv va metalldan saqlang.
- **Marmar** yumshoq va gʻovak — uni faqat toza suv va yumshoq latta bilan, iloji boricha sovunsiz yuving. Kislotadan saqlang, dogʻlarni uzoq qoldirmang.

Ikki toshning farqi — [Granit yoki marmar](/maqolalar/granit-yoki-marmar) maqolasida, qora granit parvarishi — [Qora granit qabr toshi: afzalliklari va kamchiliklari](/maqolalar/qora-granit-afzalliklari) maqolasida.

## Tozalash yordam bermasa
Baʼzi muammolarni yuvish bilan hal qilib boʻlmaydi:

- **Yozuvlar xiralashgan va qiyin oʻqiladi** — xiralashgan yozuvlarni yangilaymiz.
- **Tosh qiyshaygan, yorilgan yoki shikastlangan** — usta koʻrib, taʼmirlash mumkinmi yoki almashtirish kerakmi, aytadi.
- **Tosh juda eskirgan** — eski yodgorlikni olib tashlab, oʻrniga yangisini oʻrnatamiz.

Bu xizmatlar haqida — [Xizmatlar](/xizmatlar) sahifasida. Yodgorlikning suratini Telegramga yuboring — usta koʻrib, nima qilish mumkinligini aytadi. Biz bilan bogʻlanish — [Aloqa](/aloqa) sahifasida.$md$)
on conflict (slug) do nothing;

update site_pages
set body_uz = $md$Portret va yozuv yodgorlikning eng muhim qismi: aynan ular orqali yaqin insoningiz xotirasi toshda qoladi. Shuning uchun bu ishni shoshilmasdan bajaramiz va dizaynni har doim oldindan siz bilan kelishamiz.

## Portret: uch usul
### Qoʻlda (urma usulida) gravirovka
Usta portretni maxsus asbob bilan tosh yuzasiga nuqtama-nuqta urib, oʻyib chiqadi. Tasvirdagi yorugʻ va soya nuqtalarning zichligi orqali hosil boʻladi. Bu usulda qora granit eng yaxshi natija beradi: oʻyilgan joylar och rangda chiqib, qora fonda aniq koʻrinadi.

### Lazer gravirovka
Surat kompyuterda lazer uchun tayyorlanadi, soʻng lazer stanok uni tosh yuzasiga juda mayda nuqtalar bilan tushiradi. Suratdagi mayda detallar aniq takrorlanadi. Bu usulda ham qora granit eng yaxshi natija beradi.

### Rassom chizgan portret
Rassom portretni toshga maxsus boʻyoq bilan, qoʻlda chizadi. Tasvir oq-qora boʻladi. Bu usul tasvirga jonli, badiiy koʻrinish beradi.

Qaysi usul sizning suratingizga mosroq ekanini usta suratni koʻrib maslahat beradi.

## Yozuvlar
Toshga quyidagilarni yozamiz:
- Ism-sharif, tugʻilgan va vafot etgan sanalar
- Arabcha yozuvlar: Bismilloh, oyatlar va duolar
- Xotira soʻzlari, masalan: «Oxiratingiz obod boʻlsin»
- Hilol va yulduz, gul va boshqa naqshlar

Yozuv va naqshlar qoʻlda yoki lazer stanokda oʻyiladi. Oʻyilgan yozuvni boʻyamasdan qoldirish yoki oq yoxud oltin rangga boʻyash mumkin — tanlov sizda.

Ism-sharif qanday yozilishi kerakligini harfma-harf yozib yuboring — xato chiqmasligi uchun shunday qilish eng ishonchli. Qaysi oyat yoki duoni yozishni bilmasangiz, ustadan soʻrang.

## Suratga talablar
- Imkon qadar aniq va yorugʻ surat, yuz toʻliq va yaxshi koʻrinsin.
- Asl suratni yuboring: skrinshot yoki bir necha marta qayta yuborilgan surat sifatini yoʻqotadi. Telegramda suratni «fayl» sifatida yuborsangiz, sifati pasaymaydi.
- Qogʻozdagi eski suratni yorugʻ joyda, yaltiramaydigan qilib, toʻgʻridan suratga oling.
- Eski yoki xira surat boʻlsa ham yuboring — usta koʻrib, nima qilish mumkinligini aytadi.

## Jarayon
1. Surat va yozuv matnini [Telegram (@toshtarosh)](https://t.me/toshtarosh) orqali yuborasiz yoki [buyurtma formasiga](/buyurtma) biriktirasiz.
2. Usta suratni koʻrib, usul va joylashuvni taklif qiladi.
3. Dizaynni tasdiqlaysiz — ish faqat shundan keyin boshlanadi.
4. Portret va yozuv toshga tushiriladi, yodgorlik tayyorlanadi va oʻrnatiladi.

## Narxi
Portret va yozuv narxi usul, oʻlcham va yozuvlar hajmiga bogʻliq. Aniq narxni usta suratni koʻrib aytadi. Yodgorlikning umumiy taxminiy narxini [kalkulyatorda](/kalkulyator) hisoblashingiz mumkin.

Yuborgan suratlaringiz faqat buyurtmani bajarish uchun ishlatiladi — [Maxfiylik siyosati](/maxfiylik).$md$
where slug = 'portret' and kind = 'page' and md5(body_uz) = '10cf6e0de83e1ef5b986ecb368bdaad3';

update site_pages
set body_uz = $md$MARMAR — Jizzax viloyatidagi tosh ustaxonasi. Biz granit va marmardan qabr toshlari (yodgorliklar) tayyorlaymiz, ularga portret va yozuvlarni gravirovka qilamiz hamda qabristonga olib borib oʻrnatamiz. Toshni kesish, sayqallash va gravirovka oʻz ustaxonamizda bajariladi, shuning uchun ishning har bir bosqichi bitta jamoa nazoratida boʻladi. Ustalarimiz tosh bilan 20 yildan beri ishlaydi.

Quyida har bir xizmat nimani oʻz ichiga olishi, qancha vaqt olishi va narxi nimaga bogʻliqligi yozilgan. Savolingiz boʻlsa, qoʻngʻiroq qiling yoki [Telegram (@toshtarosh)](https://t.me/toshtarosh) ga yozing — ish vaqtida (9:00–17:00) 1 soat ichida javob beramiz.

## Yodgorlik tayyorlash
Granit va marmardan turli shakl va oʻlchamdagi qabr toshlarini oʻz ustaxonamizda kesamiz va sayqallaymiz.
- **Tayyor modellar.** Oʻlchami va narxi koʻrsatilgan modellar — [katalogda](/katalog).
- **Oʻz dizayningiz.** Shakl, tosh va yozuvlar joylashuvini [konstruktorda](/konstruktor) oʻzingiz yigʻib koʻrishingiz yoki ustaga namuna rasmini yuborishingiz mumkin.
- **Tosh tanlash.** Granit uzoq yillarga chidamli va deyarli parvarish talab qilmaydi, marmar nafis, lekin yumshoqroq. Farqlari — [Tosh turlari](/tosh-turlari) sahifasida.

Ish siz dizaynni maʼqullaganingizdan keyingina boshlanadi. Tayyorlash muddati buyurtma va kelishuvga qarab 2 kundan 20 kungacha.

## Portret va yozuv gravirovkasi
Yodgorlikdagi eng nozik ish — portret va yozuvlar. Biz ularni qoʻlda yoki lazer stanokda bajaramiz:
- **Urma usulida gravirovka** — usta portretni maxsus asbob bilan tosh yuzasiga nuqtama-nuqta urib oʻyadi. Qora granitda tasvir ayniqsa aniq chiqadi.
- **Lazer gravirovka** — surat kompyuterda tayyorlanib, lazer stanok uni toshga mayda nuqtalar bilan tushiradi. Mayda detallar va kichik yozuvlar aniq chiqadi.
- **Rassom chizgan portret** — rassom tasvirni toshga maxsus boʻyoq bilan qoʻlda chizadi, tasvir oq-qora boʻladi.
- **Yozuvlar** — ism-sharif, tugʻilgan va vafot etgan sanalar, Bismilloh, oyat va duolar, xotira soʻzlari, hilol va yulduz, gul va boshqa naqshlar. Yozuvlar boʻyalmagan holda qoldiriladi yoki oq yoxud oltin rangga boʻyaladi.

Portret uchun aniq va yorugʻ surat kerak. Eski yoki xira surat boʻlsa ham yuboring — usta koʻrib, nima qilish mumkinligini aytadi. Batafsil — [Portret va yozuv](/portret) sahifasida.

## Oʻrnatish
Tayyor yodgorlikni qabristonga olib borib, mustahkam qilib oʻrnatamiz. Oʻrnatish narxi **150 000 soʻmdan** boshlanadi, aniq narx buyurtmaga qarab kelishiladi. Qabriston nomi va moʻljallarni aytsangiz, usta joyni oʻzi topadi — bu ayniqsa uzoqda yashaydigan oilalar uchun qulay.

## Eski toshni almashtirish
Eski yodgorlik eskirgan yoki shikastlangan boʻlsa, uni olib tashlab (demontaj qilib), oʻrniga yangisini oʻrnatamiz. Yangi tosh uchun dizayn, yozuv va portret odatdagidek oldindan siz bilan kelishiladi.

## Taʼmirlash va yozuvlarni yangilash
Eski yodgorlikni tiklaymiz va xiralashgan yozuvlarni yangilaymiz. Tosh qiyshaygan yoki shikastlangan boʻlsa, ustaga surat yuboring — taʼmirlash mumkinmi yoki almashtirish kerakmi, aytib beradi. Yodgorlikni qanday parvarish qilish haqida — [maqolamizda](/maqolalar/yodgorlikni-parvarish-qilish).

## Yetkazib berish
Jizzax viloyatining barcha tumanlariga va boshqa viloyatlarga yetkazib beramiz. Yetkazish narxi masofaga qarab kelishiladi.

## Padakolnik
Granit, marmar va zarbanddan deraza tokchasi (padakolnik) tayyorlaymiz — oʻlchamingiz boʻyicha, toʻgʻri, yumaloq yoki qiya (faska) chetli. Taxminiy narxni [padakolnik sahifasida](/padakolnik) hisoblang.

## Uzoqdan buyurtma
Chet elda yoki boshqa shaharda boʻlsangiz ham, ustaxonaga kelmasdan buyurtma bera olasiz: dizaynni Telegramda tasdiqlaysiz, oldindan toʻlovni karta orqali qilasiz, oʻrnatilgach foto va video hisobot olasiz. [Batafsil](/uzoqdan-buyurtma)

## Buyurtma qanday beriladi
1. **Bogʻlaning** — qoʻngʻiroq qiling, Telegramga yozing yoki [buyurtma formasini](/buyurtma) toʻldiring.
2. **Kelishing** — model, tosh, oʻlcham, yozuv va portretni ustaga ayting. Taxminiy narxni [kalkulyatorda](/kalkulyator) oldindan hisoblab koʻrishingiz mumkin.
3. **Dizaynni tasdiqlang** — ish faqat siz maʼqullaganingizdan keyin boshlanadi.
4. **Oldindan toʻlov** — narxning 50 foizi, qolgani kelishuvga koʻra.
5. **Tayyorlash va oʻrnatish** — 2 kundan 20 kungacha. Buyurtma holatini [kuzatish](/kuzatish) sahifasida bilib olasiz.

## Ustaxonalarimiz
Ikkita ustaxonamiz bor: Doʻstlik tumanida (avtoshoxbekat hududida) va Jizzax shahrida (Islom Karimov shoh koʻchasi, Xoʻja mozor qabristoni yonida). Ish vaqti — har kuni 9:00–17:00. Telefonlar va xaritadagi joylashuv — [Aloqa](/aloqa) sahifasida.$md$
where slug = 'xizmatlar' and kind = 'page' and md5(body_uz) = '895f377bb5b986280e200d1dcfc5c517';
