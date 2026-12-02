-- =====================================================================
-- Ichki "MARMAR ustaxona" dasturi bilan integratsiya.
--
-- Ichki dastur o'z login/token tizimidan foydalanadi. Sayt buyurtmalarini
-- ko'rish uchun alohida parol kerak bo'lmasligi uchun, token MAVJUD
-- public.pull() funksiyasi orqali tekshiriladi (mavjud funksiya
-- o'zgartirilmaydi, faqat chaqiriladi).
-- =====================================================================

create or replace function public.site_internal_check(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_token,'') = '' then raise exception 'AUTH'; end if;
  begin
    -- kelajakdagi sana: hech qanday qator qaytmaydi, faqat token tekshiriladi
    execute format('select public.pull(p_token => %L, p_since => %L)', p_token, '2999-01-01T00:00:00Z');
  exception when others then
    if sqlerrm = 'AUTH' then raise exception 'AUTH'; end if;
    raise exception 'SITE_LINK:%', sqlerrm;
  end;
end $$;

create or replace function public.site_internal_orders(p_token text, p_limit int default 150)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.site_internal_check(p_token);
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'no', o.no, 'name', o.name, 'phone', o.phone, 'country', o.country,
      'product', o.product_name, 'comment', o.comment, 'files', jsonb_array_length(o.attachments),
      'source', o.source, 'status', o.status, 'sale', o.internal_sale,
      'created_at', o.created_at, 'note', o.admin_note) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

create or replace function public.site_internal_set_status(p_token text, p_id uuid, p_status text, p_actor text default '', p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.site_internal_check(p_token);
  if p_status not in ('new','accepted','contacted','estimating','production','ready','installed','completed','cancelled') then
    raise exception 'BAD_STATUS';
  end if;
  perform set_config('marmar.actor', left(coalesce(nullif(p_actor,''),'Ustaxona'),80) || ' (ustaxona)', true);
  perform set_config('marmar.note', left(coalesce(p_note,''),500), true);
  update public.site_orders set status = p_status where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;

-- Sayt buyurtmasi ichki dasturda savdoga aylantirilganda bog'lash
create or replace function public.site_internal_link_sale(p_token text, p_id uuid, p_sale text, p_actor text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.site_internal_check(p_token);
  perform set_config('marmar.actor', left(coalesce(nullif(p_actor,''),'Ustaxona'),80) || ' (ustaxona)', true);
  perform set_config('marmar.note', 'Savdo №' || left(coalesce(p_sale,''),40), true);
  update public.site_orders
     set internal_sale = left(coalesce(p_sale,''),40),
         status = case when status in ('new','contacted','estimating') then 'accepted' else status end
   where id = p_id;
end $$;

revoke all on function public.site_internal_check(text) from public;
grant execute on function public.site_internal_orders(text,int) to anon, authenticated;
grant execute on function public.site_internal_set_status(text,uuid,text,text,text) to anon, authenticated;
grant execute on function public.site_internal_link_sale(text,uuid,text,text) to anon, authenticated;
