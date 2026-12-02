-- Xavfsizlikni kuchaytirish (Supabase Security Advisor tavsiyalari bo'yicha)

-- trigger funksiyalari tashqaridan chaqirilmaydi
revoke execute on function public.site_audit_trg() from public, anon, authenticated;
revoke execute on function public.site_orders_history_trg() from public, anon, authenticated;
revoke execute on function public.site_touch_trg() from public, anon, authenticated;
alter function public.site_touch_trg() set search_path = public;

-- faqat tizimga kirgan foydalanuvchilar uchun
revoke execute on function public.site_role() from public, anon;
revoke execute on function public.site_is_admin() from public, anon;
revoke execute on function public.site_claim_first_admin(text) from public, anon;
revoke execute on function public.site_log_login() from public, anon;
revoke execute on function public.site_my_orders() from public, anon;
revoke execute on function public.site_stats(timestamptz,timestamptz,text) from public, anon;
revoke execute on function public.site_publish() from public, anon;
revoke execute on function public.site_discard_drafts() from public, anon;
revoke execute on function public.site_order_set_status(uuid,text,text) from public, anon;

-- site_can mehmon uchun ham kerak (kategoriya/mahsulot RLS siyosatlarida ishlatiladi), faqat true/false qaytaradi
grant execute on function public.site_can(text) to anon, authenticated;
grant execute on function public.site_is_admin() to authenticated;
