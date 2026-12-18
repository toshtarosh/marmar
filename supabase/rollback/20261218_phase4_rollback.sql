-- =====================================================================
-- 4-bosqich (18.12.2026) — bazadagi o'zgarishlardan OLDINGI holat (zaxira)
-- 20261218000002_phase4_portfolio.sql ni bekor qilish.
-- Supabase -> SQL Editor -> shu faylni ishga tushiring.
-- DIQQAT: 1-qism portfolio jadvalini o'chiradi. Unga ish kiritilgan bo'lsa,
-- avval ma'lumotni saqlab oling (select * from site_portfolio).
-- =====================================================================

-- 1) Portfolio jadvali
drop table if exists public.site_portfolio;

-- 2) Toifalar: qo'shilgan maydonlar
alter table public.site_categories
  drop column if exists seo_title_uz, drop column if exists seo_title_ru,
  drop column if exists seo_desc_uz,  drop column if exists seo_desc_ru,
  drop column if exists intro_uz,     drop column if exists intro_ru;

-- 3) Hero: eski matn va havolalar (aynan avvalgi qiymat)
update public.site_sections set content = $json${"ru": {"btn1": "Оставить заявку", "btn2": "Каталог", "title": "Сохраняем память в камне", "subtitle": "Памятники из гранита и мрамора: дизайн, гравировка и установка — в одном месте."}, "uz": {"btn1": "Buyurtma berish", "btn2": "Katalog", "title": "Xotirani toshda abadiylashtiramiz", "subtitle": "Granit va marmardan yodgorliklar: dizayn, gravirovka va o'rnatish — bir joyda."}, "image": "", "btn1_link": "#order", "btn2_link": "#products", "image_mobile": ""}$json$::jsonb
 where key = 'hero';

-- 4) Bo'limlar tartibi
update public.site_sections set sort = 3 where key = 'process';
update public.site_sections set sort = 4 where key = 'about';
update public.site_sections set sort = 5 where key = 'gallery';
