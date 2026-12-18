-- =====================================================================
-- Maxfiylik: cookie-banner yoqiladi (Yandex Metrika va Webvisor faqat
-- tashrifchi roziligi bilan yuklanadi) va maxfiylik siyosati matni
-- saytda haqiqatda yig'iladigan ma'lumotlarga moslashtiriladi.
-- Matnni keyin admin panel -> Sozlamalar orqali tahrirlash mumkin.
-- Qaytarish: supabase/rollback/20261217_phase3_rollback.sql (2-qism).
-- =====================================================================
update public.site_settings
   set value = jsonb_set(value, '{privacy}', coalesce(value->'privacy', '{}'::jsonb) || jsonb_build_object(
     'cookie_banner', true,
     'policy_uz', $uz$Bu sahifada toshtarosh.uz saytida qanday maʼlumotlar yigʻilishi va ular nima uchun ishlatilishi tushuntiriladi.

1. Buyurtma maʼlumotlari
Ariza yuborganingizda ismingiz, telefon raqamingiz, izohingiz, tanlagan filial va mahsulot hamda yuklagan fayllaringiz saqlanadi. Ular faqat siz bilan bogʻlanish va buyurtmani bajarish uchun ishlatiladi. Fayllar yopiq omborda saqlanadi, ularni faqat buyurtmalar bilan ishlaydigan xodimlar koʻradi.

2. Saytning oʻz statistikasi
Sayt qaysi sahifalar koʻrilgani, tashrif manbasi, qurilma turi va taxminiy mamlakat haqida anonim statistika yigʻadi. Buning uchun tasodifiy identifikator ishlatiladi. IP manzil saqlanmaydi, ismingiz aniqlanmaydi.

3. Yandex Metrika va cookie fayllar
Roziligingiz bilan saytda Yandex Metrika ishga tushadi. U cookie fayllardan foydalanadi va Vebvizor vositasi orqali sahifadagi harakatlarni (sahifani aylantirish, bosishlar) yozib oladi. Bu maʼlumotlar saytni qulayroq qilish uchun ishlatiladi va Yandex maxfiylik siyosatiga muvofiq qayta ishlanadi. Rad etsangiz, Yandex Metrika yuklanmaydi va tashrifingiz statistikaga yozilmaydi.

4. Tanlovingizni oʻzgartirish
Rozilikni istalgan vaqtda shu sahifa pastidagi tugmalar orqali berishingiz yoki bekor qilishingiz mumkin.

Savollar boʻlsa, saytdagi telefon raqamlari yoki Telegram orqali murojaat qiling.$uz$,
     'policy_ru', $ru$На этой странице объясняется, какие данные собирает сайт toshtarosh.uz и для чего они используются.

1. Данные заявки
Когда вы отправляете заявку, сохраняются ваше имя, номер телефона, комментарий, выбранный филиал и изделие, а также загруженные файлы. Они используются только для связи с вами и выполнения заказа. Файлы хранятся в закрытом хранилище, доступ к ним есть только у сотрудников, работающих с заказами.

2. Собственная статистика сайта
Сайт собирает анонимную статистику: какие страницы просмотрены, источник перехода, тип устройства и примерная страна. Для этого используется случайный идентификатор. IP-адрес не сохраняется, ваше имя не определяется.

3. Яндекс Метрика и файлы cookie
С вашего согласия на сайте запускается Яндекс Метрика. Она использует файлы cookie и с помощью Вебвизора записывает действия на странице (прокрутку, клики). Эти данные используются для улучшения сайта и обрабатываются в соответствии с политикой конфиденциальности Яндекса. Если вы откажетесь, Яндекс Метрика не загружается и ваш визит не записывается в статистику.

4. Изменение выбора
Вы можете дать или отозвать согласие в любой момент с помощью кнопок внизу этой страницы.

По вопросам обращайтесь по телефонам на сайте или в Telegram.$ru$
   ))
 where key = 'main';
