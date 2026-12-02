-- =====================================================================
-- Ichki "MARMAR ustaxona" dasturi bilan integratsiya.
--
-- Ichki dastur o'z login/token tizimidan foydalanadi. Token MAVJUD
-- public._me() funksiyasi orqali tekshiriladi (u o'zgartirilmaydi,
-- faqat chaqiriladi). Sayt buyurtmalarini faqat "admin" va "seller"
-- rolidagi xodimlar ko'radi va o'zgartiradi. Xodim ismi ham bazadan olinadi.
-- =====================================================================

create or replace function public.site_internal_me(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  if coalesce(p_token,'') = '' then raise exception 'AUTH'; end if;
  u := public._me(p_token);                      -- noto'g'ri token bo'lsa 'AUTH'
  if coalesce(u->>'role','') not in ('admin','seller') then raise exception 'ROLE'; end if;
  return u;
end $$;

-- eski nom bilan ham ishlasin (avvalgi versiya bilan moslik)
create or replace function public.site_internal_check(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin perform public.site_internal_me(p_token); end $$;

create or replace function public.site_internal_orders(p_token text, p_limit int default 150)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.site_internal_me(p_token);
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'no', o.no, 'name', o.name, 'phone', o.phone, 'country', o.country,
      'product', o.product_name, 'comment', o.comment, 'files', jsonb_array_length(o.attachments),
      'source', o.source, 'status', o.status, 'sale', o.internal_sale,
      'created_at', o.created_at, 'note', o.admin_note) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

-- p_actor qoldirilgan (eski chaqiruvlar bilan moslik uchun), lekin ism bazadan olinadi
create or replace function public.site_internal_set_status(p_token text, p_id uuid, p_status text, p_actor text default '', p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := public.site_internal_me(p_token);
  if p_status not in ('new','accepted','contacted','estimating','production','ready','installed','completed','cancelled') then
    raise exception 'BAD_STATUS';
  end if;
  perform set_config('marmar.actor', left(coalesce(nullif(u->>'name',''),'Ustaxona'),80) || ' (ustaxona)', true);
  perform set_config('marmar.note', left(coalesce(p_note,''),500), true);
  update public.site_orders set status = p_status where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;

-- Sayt buyurtmasi ichki dasturda savdoga aylantirilganda bog'lash
create or replace function public.site_internal_link_sale(p_token text, p_id uuid, p_sale text, p_actor text default '')
returns void language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := public.site_internal_me(p_token);
  perform set_config('marmar.actor', left(coalesce(nullif(u->>'name',''),'Ustaxona'),80) || ' (ustaxona)', true);
  perform set_config('marmar.note', 'Savdo №' || left(coalesce(p_sale,''),40), true);
  update public.site_orders
     set internal_sale = left(coalesce(p_sale,''),40),
         status = case when status in ('new','contacted','estimating') then 'accepted' else status end
   where id = p_id;
end $$;

revoke all on function public.site_internal_me(text) from public, anon, authenticated;
revoke all on function public.site_internal_check(text) from public, anon, authenticated;
grant execute on function public.site_internal_orders(text,int) to anon, authenticated;
grant execute on function public.site_internal_set_status(text,uuid,text,text,text) to anon, authenticated;
grant execute on function public.site_internal_link_sale(text,uuid,text,text) to anon, authenticated;
