-- =====================================================================
-- 3-bosqich (17.12.2026) — bazadagi o'zgarishlardan OLDINGI holat (zaxira)
-- Kunlik "Zaxira nusxa" workflow'i ishlamagani uchun (GitHub Secrets'da
-- SUPABASE_DB_URL yo'q) o'zgaradigan obyektlarning aniq nusxasi shu yerda.
-- Qaytarish kerak bo'lsa: Supabase -> SQL Editor -> shu faylni ishga tushiring.
-- =====================================================================

-- 1) 20261217000001_login_throttle.sql ni bekor qilish: login() eski ko'rinishi
CREATE OR REPLACE FUNCTION public.login(p_login text, p_pw text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare a accounts; v_tok text; v_act boolean;
begin
  select * into a from accounts where login = lower(trim(p_login));
  if not found or a.pw <> crypt(coalesce(p_pw, ''), a.pw) then
    perform pg_sleep(0.4);
    raise exception 'BAD';
  end if;
  select coalesce((data->>'active')::boolean, true) into v_act from docs where col = 'users' and id = a.id and not deleted;
  if v_act is not true then raise exception 'INACTIVE'; end if;
  delete from sessions where last_at < now() - interval '90 days';
  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into sessions(token, uid) values (v_tok, a.id);
  return jsonb_build_object('token', v_tok, 'id', a.id);
end $function$;
drop table if exists public.login_fails;

-- 2) 20261217000002_privacy_banner.sql ni bekor qilish: privacy eski qiymati
update public.site_settings
   set value = jsonb_set(value, '{privacy}', $json${"policy_ru": "Мы анонимно собираем статистику посещений (страна, тип устройства, просмотренные страницы). IP-адрес не сохраняется. Имя и телефон сохраняются только когда вы отправляете заявку и используются только для связи с вами.", "policy_uz": "Biz saytdan foydalanish statistikasini (mamlakat, qurilma turi, ko'rilgan sahifalar) anonim tarzda yig'amiz. IP manzil saqlanmaydi. Ism va telefon raqami faqat siz buyurtma yuborganingizda saqlanadi va faqat siz bilan bog'lanish uchun ishlatiladi.", "cookie_banner": false}$json$::jsonb)
 where key = 'main';

-- 3) 20261218000001_webvisor_off.sql ni bekor qilish: Vebvizor yana yoqiladi.
-- (Maxfiylik matni 2-qismda to'liq eski holatiga qaytariladi.)
update public.site_settings
   set value = jsonb_set(value, '{analytics,webvisor}', 'true'::jsonb)
 where key = 'main';
