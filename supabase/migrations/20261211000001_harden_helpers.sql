-- Xavfsizlik: ichki yordamchi funksiyalar tashqaridan (/rest/v1/rpc/...) chaqirilmasin.
--
-- Bu funksiyalarni ilova to'g'ridan-to'g'ri chaqirmaydi (ichki dastur, sayt va Edge funksiyalar kodida yo'q):
--   _att_close_old, _install_day, _branch_dist  — faqat att_mark / att_ping ichidan (SECURITY DEFINER, egasi postgres)
--   _push_on_act, _push_on_chat, _push_on_site  — triggerlar (act_log, chat_messages, site_orders)
--   rls_auto_enable                              — event trigger (ensure_rls)
-- SECURITY DEFINER funksiya ichidan chaqiruv egasi (postgres) huquqi bilan bajariladi, trigger esa ishga tushganda
-- EXECUTE huquqi tekshirilmaydi — shuning uchun huquqni olish ilova ishiga ta'sir qilmaydi.
--
-- Diqqat: Postgres yangi funksiyaga EXECUTE ni PUBLIC ga beradi, anon va authenticated esa PUBLIC orqali ham meros oladi.
-- Shuning uchun PUBLIC dan ham olinadi; postgres va service_role huquqi qoladi.
-- Funksiya DROP qilinib qayta yaratilsa, huquqlar qayta tiklanadi — o'shanda bu REVOKE larni takrorlash kerak.

revoke execute on function public._att_close_old(text) from public, anon, authenticated;
revoke execute on function public._install_day(text) from public, anon, authenticated;
revoke execute on function public._branch_dist(text, double precision, double precision) from public, anon, authenticated;
revoke execute on function public._push_on_act() from public, anon, authenticated;
revoke execute on function public._push_on_chat() from public, anon, authenticated;
revoke execute on function public._push_on_site() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- search_path qat'iy belgilansin (boshqa sxemadagi bir xil nomli obyekt bilan almashtirib bo'lmasin)
alter function public._som(numeric) set search_path = public;
alter function public._dm(text) set search_path = public;
alter function public._geo_m(double precision, double precision, double precision, double precision) set search_path = public;
