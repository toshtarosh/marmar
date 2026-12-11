-- Ombor -> sayt katalogi.
-- Ichki dasturdagi mahsulot/xizmatda "Saytda ko'rsatish" (data.site = true) belgisi bo'lsa
-- va rasmi (data.images), o'lchami (data.size), narxi (data.price > 0) kiritilgan bo'lsa,
-- site_products jadvalida unga bog'langan yozuv (stock_id) avtomatik yaratiladi/yangilanadi
-- va saytda ko'rinadi. Shartlardan biri yo'qolsa yoki mahsulot o'chirilsa — yozuv yashiriladi
-- (o'chirilmaydi). Ombordan boshqariladigan maydonlar: nomi, narxi, rasmlari, o'lchami, materiali,
-- ko'rinishi. Tavsif, ruscha nom, kategoriya, tartib — admin panelda qoladi.

alter table public.site_products
  add column if not exists stock_id text,
  add column if not exists size text not null default '',
  add column if not exists material text not null default '';
create unique index if not exists site_products_stock_uidx on public.site_products(stock_id) where stock_id is not null;

create or replace function public._stock_site_sync(p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare d docs; j jsonb; v_imgs jsonb; v_ok boolean; v_name text; v_size text; v_mat text; v_price numeric;
        v_cat uuid; v_sid uuid; v_slug text;
begin
  select * into d from docs where col = 'products' and id = p_id;
  if not found then
    update site_products set visible = false where stock_id = p_id and visible;
    return;
  end if;
  j := d.data;
  v_imgs := case when jsonb_typeof(j->'images') = 'array'
                 then (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(j->'images') with ordinality t(x, i)
                        where jsonb_typeof(x) = 'string' and (x #>> '{}') ~ '^https://' and i <= 8)
                 else '[]'::jsonb end;
  v_name := left(btrim(coalesce(j->>'name', '')), 200);
  v_size := left(btrim(coalesce(j->>'size', '')), 60);
  v_mat := left(btrim(coalesce(j->>'material', '')), 60);
  v_price := case when coalesce(j->>'price', '') ~ '^\d{1,12}(\.\d+)?$' then (j->>'price')::numeric else 0 end;
  v_ok := not d.deleted and coalesce(j->>'site', 'false') = 'true' and jsonb_array_length(v_imgs) > 0
          and v_size <> '' and v_price > 0 and v_name <> '';
  select id into v_sid from site_products where stock_id = p_id;
  if v_sid is null then
    if not v_ok then return; end if;
    v_slug := case
      when j->>'category' = 'Xizmat' then case when lower(v_name) ~ 'portret|gravir' then 'portrait' else 'services' end
      when j->>'category' = 'Yodgorlik tosh' and lower(v_mat || ' ' || v_name) ~ 'marmar|mramor|marble' then 'marble'
      when j->>'category' = 'Yodgorlik tosh' and lower(v_mat || ' ' || v_name) ~ 'granit' then 'granite'
      else null end;
    if v_slug is not null then select id into v_cat from site_categories where slug = v_slug; end if;
    insert into site_products(category_id, name_uz, price, images, visible, sort, stock_id, size, material)
    values (v_cat, v_name, v_price, v_imgs, true, coalesce((select max(sort) from site_products), 0) + 1, p_id, v_size, v_mat);
  elsif v_ok then
    update site_products
       set name_uz = v_name, price = v_price, images = v_imgs, size = v_size, material = v_mat, visible = true
     where id = v_sid
       and (name_uz, price, images, size, material, visible) is distinct from (v_name, v_price, v_imgs, v_size, v_mat, true);
  else
    update site_products set visible = false where id = v_sid and visible;
  end if;
end $$;

create or replace function public._docs_site_sync()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public._stock_site_sync(new.id);
  exception when others then
    raise warning 'stock->site sync %: %', new.id, sqlerrm;  -- ombor amali to'xtamaydi
  end;
  return null;
end $$;

drop trigger if exists docs_site_sync on public.docs;
create trigger docs_site_sync after insert or update on public.docs
  for each row when (new.col = 'products') execute function public._docs_site_sync();

revoke execute on function public._stock_site_sync(text) from public, anon, authenticated;
revoke execute on function public._docs_site_sync() from public, anon, authenticated;

-- Admin paneldagi "narxlarni foizga o'zgartirish" ombordan boshqariladigan mahsulotlarga tegmaydi
-- (ularning narxi ichki dasturdagi Ombordan olinadi).
create or replace function public.site_bulk_price(p_category uuid, p_percent numeric, p_round integer default 1000)
returns integer language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.site_can('products') then raise exception 'ROLE'; end if;
  if p_percent is null or p_percent = 0 or p_percent < -90 or p_percent > 500 then raise exception 'BAD_PERCENT'; end if;
  if coalesce(p_round, 0) not in (1, 100, 1000, 10000, 100000) then raise exception 'BAD_ROUND'; end if;
  update public.site_products
     set price = greatest(0, round(price * (1 + p_percent / 100.0) / p_round) * p_round)
   where price is not null and stock_id is null and (p_category is null or category_id = p_category);
  get diagnostics n = row_count;
  perform public.site_audit_write('bulk_price', 'site_products', coalesce(p_category::text, 'all'), null,
          jsonb_build_object('percent', p_percent, 'round', p_round, 'count', n));
  return n;
end $$;
