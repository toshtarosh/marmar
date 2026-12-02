-- =====================================================================
-- Boshlang'ich tuzilma: kategoriyalar, bo'limlar, sozlamalar.
-- Soxta (demo) mahsulot yoki buyurtma QO'SHILMAYDI.
-- Matnlarni keyin admin paneldan o'zgartirasiz.
-- =====================================================================

insert into public.site_categories(slug,name_uz,name_ru,sort) values
  ('granite',  'Granit yodgorliklar',   'Гранитные памятники',    1),
  ('marble',   'Marmar yodgorliklar',   'Мраморные памятники',    2),
  ('custom',   'Individual dizayn',     'Индивидуальный дизайн',  3),
  ('portrait', 'Portret va gravirovka', 'Портрет и гравировка',   4),
  ('services', 'Qo''shimcha xizmatlar', 'Дополнительные услуги',  5)
on conflict (slug) do nothing;

insert into public.site_settings(key,value) values ('main', jsonb_build_object(
  'site_name','MARMAR',
  'logo','', 'favicon','',
  'phones', jsonb_build_array(),
  'telegram','', 'instagram','',
  'address_uz','Jizzax viloyati, Do''stlik tumani',
  'address_ru','Джизакская область, Дустликский район',
  'hours_uz','', 'hours_ru','',
  'map_link','', 'map_embed','',
  'languages', jsonb_build_array('uz','ru'),
  'default_lang','uz',
  'currency','UZS',
  'seo', jsonb_build_object(
     'title_uz','MARMAR — granit va marmar yodgorliklar',
     'title_ru','MARMAR — памятники из гранита и мрамора',
     'desc_uz','Yodgorlik toshlarini tayyorlash, gravirovka va o''rnatish.',
     'desc_ru','Изготовление, гравировка и установка памятников.'),
  'maintenance', false,
  'maintenance_uz','Saytda texnik ishlar olib borilmoqda. Tez orada qaytamiz.',
  'maintenance_ru','На сайте ведутся технические работы. Скоро вернёмся.',
  'analytics', jsonb_build_object('enabled', true, 'retention_days', 365),
  'notifications', jsonb_build_object('sound', true, 'browser', true),
  'privacy', jsonb_build_object('cookie_banner', true,
     'policy_uz','Biz saytdan foydalanish statistikasini (mamlakat, qurilma turi, ko''rilgan sahifalar) anonim tarzda yig''amiz. IP manzil saqlanmaydi. Ism va telefon raqami faqat siz buyurtma yuborganingizda saqlanadi va faqat siz bilan bog''lanish uchun ishlatiladi.',
     'policy_ru','Мы анонимно собираем статистику посещений (страна, тип устройства, просмотренные страницы). IP-адрес не сохраняется. Имя и телефон сохраняются только когда вы отправляете заявку и используются только для связи с вами.'),
  'sms_login', true
)) on conflict (key) do nothing;

insert into public.site_sections(key,type,sort,enabled,content) values
('hero','hero',1,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Xotirani toshda abadiylashtiramiz','subtitle','Granit va marmardan yodgorliklar: dizayn, gravirovka va o''rnatish — bir joyda.','btn1','Buyurtma berish','btn2','Katalog'),
  'ru', jsonb_build_object('title','Сохраняем память в камне','subtitle','Памятники из гранита и мрамора: дизайн, гравировка и установка — в одном месте.','btn1','Оставить заявку','btn2','Каталог'),
  'btn1_link','#order','btn2_link','#products','image','','image_mobile','')),
('products','products',2,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Katalog','subtitle','Tayyor modellar va individual buyurtmalar'),
  'ru', jsonb_build_object('title','Каталог','subtitle','Готовые модели и индивидуальные заказы'))),
('about','about',3,true, jsonb_build_object(
  'uz', jsonb_build_object('title','MARMAR haqida','body','Biz yodgorlik toshlarini o''z ustaxonamizda tayyorlaymiz, matn va portretni gravirovka qilamiz hamda qabristonga o''rnatib beramiz.'),
  'ru', jsonb_build_object('title','О MARMAR','body','Мы изготавливаем памятники в собственной мастерской, гравируем текст и портрет и устанавливаем их на месте.'),
  'image','','image_mobile','')),
('process','process',4,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Qanday ishlaymiz','steps', jsonb_build_array(
     jsonb_build_object('t','Ariza','d','Saytda yoki telefon orqali ariza qoldirasiz'),
     jsonb_build_object('t','Kelishuv','d','Model, matn va narxni birga tanlaymiz'),
     jsonb_build_object('t','Tayyorlash','d','Ustaxonada tosh kesiladi va gravirovka qilinadi'),
     jsonb_build_object('t','O''rnatish','d','Yodgorlikni joyiga o''rnatib beramiz'))),
  'ru', jsonb_build_object('title','Как мы работаем','steps', jsonb_build_array(
     jsonb_build_object('t','Заявка','d','Оставляете заявку на сайте или по телефону'),
     jsonb_build_object('t','Согласование','d','Вместе выбираем модель, текст и цену'),
     jsonb_build_object('t','Изготовление','d','В мастерской режем камень и делаем гравировку'),
     jsonb_build_object('t','Установка','d','Устанавливаем памятник на месте'))))),
('gallery','gallery',5,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Bajarilgan ishlar','subtitle','Ustaxonamiz ishlaridan namunalar'),
  'ru', jsonb_build_object('title','Наши работы','subtitle','Примеры работ нашей мастерской'))),
('contact','contact',6,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Ariza qoldiring','subtitle','Ma''lumotlaringizni qoldiring — siz bilan tez orada bog''lanamiz.'),
  'ru', jsonb_build_object('title','Оставьте заявку','subtitle','Оставьте свои данные — мы скоро свяжемся с вами.'),
  'show_map', true))
on conflict (key) do nothing;
