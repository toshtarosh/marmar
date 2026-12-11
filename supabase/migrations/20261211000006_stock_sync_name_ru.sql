-- Ombordan nom o'zgarsa, admin paneldagi eski ruscha nom tozalanadi (ruscha sahifada o'zbekcha nom chiqadi,
-- eskirgan nom qolib ketmaydi). Qolgani 20261211000004 dagidek.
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
       set name_ru = case when name_uz is distinct from v_name then '' else name_ru end,  -- eski ruscha nom eskirgan bo'ladi
           name_uz = v_name, price = v_price, images = v_imgs, size = v_size, material = v_mat, visible = true
     where id = v_sid
       and (name_uz, price, images, size, material, visible) is distinct from (v_name, v_price, v_imgs, v_size, v_mat, true);
  else
    update site_products set visible = false where id = v_sid and visible;
  end if;
end $$;

revoke execute on function public._stock_site_sync(text) from public, anon, authenticated;
