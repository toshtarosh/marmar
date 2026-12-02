-- =====================================================================
-- Mobil ilova (PWA) uchun bo'limlar. Kalitlari "app_" bilan boshlanadi:
-- saytda ko'rinmaydi, faqat ilovada. Admin panel → Sayt kontenti → "Ilova".
-- Soxta fakt qo'shilmaydi: faqat 2014-yil (12 yil) va 2026-yil (sayt va ilova).
-- =====================================================================

alter table public.site_sections drop constraint if exists site_sections_type_check;
alter table public.site_sections add constraint site_sections_type_check
  check (type in ('hero','about','products','gallery','process','contact','custom','story','timeline','stats'));

insert into public.site_sections(key,type,sort,enabled,content) values
('app_hero','hero',101,true, jsonb_build_object(
  'uz', jsonb_build_object('title','12 yillik mehnat — toshda abadiy','subtitle','Granit va marmar yodgorliklar: dizayn, gravirovka va o''rnatish. Har bir ish — bir oilaning xotirasi.','btn1','Ariza qoldirish','btn2','Ishlarimiz'),
  'ru', jsonb_build_object('title','12 лет труда — навечно в камне','subtitle','Памятники из гранита и мрамора: дизайн, гравировка и установка. Каждая работа — память целой семьи.','btn1','Оставить заявку','btn2','Наши работы'),
  'btn1_link','/ariza','btn2_link','/ishlar','image','','image_mobile','')),
('app_stats','stats',102,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Raqamlarda'),
  'ru', jsonb_build_object('title','В цифрах'),
  'items', jsonb_build_array(
     jsonb_build_object('value','12','suffix','+','uz','yillik tajriba','ru','лет опыта')))),
('app_story','story',103,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Bizning yo''limiz',
        'body','2014-yilda boshlangan yo''l. Har bir kesilgan tosh, har bir o''yilgan harf va har bir o''rnatilgan yodgorlik ortida — oilalarning xotirasi va ustalarimizning mashaqqatli mehnati turadi. Qiyin kunlar ham, quvonchli yutuqlar ham bo''ldi — barchasi bizni bugungi MARMAR qildi.',
        'quote','','quote_author',''),
  'ru', jsonb_build_object('title','Наш путь',
        'body','Путь, начавшийся в 2014 году. За каждым распиленным камнем, каждой высеченной буквой и каждым установленным памятником — память семей и упорный труд наших мастеров. Были и трудные дни, и радостные победы — всё это сделало MARMAR таким, какой он сегодня.',
        'quote','','quote_author',''),
  'image','')),
('app_timeline','timeline',104,true, jsonb_build_object(
  'uz', jsonb_build_object('title','12 yil tarixi','subtitle','Qiyinchiliklar va yutuqlar yo''li'),
  'ru', jsonb_build_object('title','12 лет истории','subtitle','Путь через трудности к достижениям'),
  'items', jsonb_build_array(
     jsonb_build_object('year','2014','kind','milestone','image','',
        'uz', jsonb_build_object('t','MARMAR ustaxonasi tashkil topdi','d','Birinchi tosh, birinchi buyurtma, birinchi ishonch.'),
        'ru', jsonb_build_object('t','Основана мастерская MARMAR','d','Первый камень, первый заказ, первое доверие.')),
     jsonb_build_object('year','2026','kind','milestone','image','',
        'uz', jsonb_build_object('t','MARMAR.uz sayti va mobil ilovasi','d','12 yillik tajriba endi har bir xonadonga yaqin.'),
        'ru', jsonb_build_object('t','Сайт и мобильное приложение MARMAR.uz','d','12 лет опыта — теперь ближе к каждому дому.'))))),
('app_products','products',105,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Katalog','subtitle','Tanlangan modellar'),
  'ru', jsonb_build_object('title','Каталог','subtitle','Избранные модели'))),
('app_gallery','gallery',106,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Bajarilgan ishlar','subtitle','Har biri — alohida hikoya'),
  'ru', jsonb_build_object('title','Наши работы','subtitle','Каждая — отдельная история'))),
('app_contact','contact',107,true, jsonb_build_object(
  'uz', jsonb_build_object('title','Biz bilan bog''laning','subtitle','Ariza qoldiring — usta o''zi qo''ng''iroq qiladi.'),
  'ru', jsonb_build_object('title','Свяжитесь с нами','subtitle','Оставьте заявку — мастер сам перезвонит.'),
  'show_map', true))
on conflict (key) do nothing;
