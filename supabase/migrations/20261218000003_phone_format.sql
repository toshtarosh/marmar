-- Asosiy telefonni o'qilishi oson ko'rinishga keltirish (raqamning o'zi o'zgarmaydi).
-- Eski qiymat (2026-12-18 tekshirildi): site_settings.key='main' -> value.phones = ["+998 200155050"], draft = null.
-- Qaytarish: supabase/rollback/20261218_phone_format_rollback.sql
-- Faqat qiymat aynan eski ko'rinishda bo'lsa o'zgaradi (admin keyin boshqasini yozgan bo'lsa tegmaydi).
update site_settings
   set value = jsonb_set(value, '{phones}', '["+998 20 015 50 50"]'::jsonb)
 where key = 'main'
   and value->'phones' = '["+998 200155050"]'::jsonb;
