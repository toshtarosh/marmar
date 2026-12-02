-- Birinchi administrator endi `first-admin` Edge Function orqali (email xatisiz) yaratiladi,
-- shuning uchun auth.users'dagi avto-tasdiqlash triggeri kerak emas.
drop trigger if exists site_autoconfirm_first_admin on auth.users;
drop function if exists public.site_autoconfirm_first_admin();

-- SMS (Eskiz) ulanmaguncha mijoz kabinetini vaqtincha yopamiz (admin panel → Sozlamalar'dan yoqiladi)
update public.site_settings set value = jsonb_set(value, '{sms_login}', 'false'::jsonb) where key = 'main';
