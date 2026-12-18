-- 20261218000003_phone_format.sql ni qaytarish: telefonni eski ko'rinishiga tiklaydi.
update site_settings
   set value = jsonb_set(value, '{phones}', '["+998 200155050"]'::jsonb)
 where key = 'main'
   and value->'phones' = '["+998 20 015 50 50"]'::jsonb;
