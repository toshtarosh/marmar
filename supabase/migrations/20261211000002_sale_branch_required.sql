-- Yangi savdoda filial majburiy: saytda filiallar sozlangan bo'lsa,
-- create_sale filialsiz yoki noma'lum filial bilan savdo qabul qilmaydi.
-- Mavjud savdolarga tegilmaydi (faqat yangi yozuvlar tekshiriladi).
create or replace function public.create_sale(p_token text, p_sale jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare u jsonb; it jsonb; p docs; v_y text := to_char(now() at time zone 'Asia/Tashkent', 'YYYY'); mx int; v_no text;
        v_id text := coalesce(nullif(p_sale->>'id', ''), gen_random_uuid()::text); s jsonb := p_sale - 'id';
        v_br jsonb;
begin
  u := _me(p_token);
  perform set_config('app.op', 'sale', true);
  if u->>'role' not in ('admin', 'seller') then raise exception 'ROLE'; end if;
  perform pg_advisory_xact_lock(777);
  if exists(select 1 from docs where col = 'sales' and id = v_id) then
    return (select data || jsonb_build_object('id', id) from docs where col = 'sales' and id = v_id);
  end if;
  -- FILIAL_MAJBURIY
  select value->'branches' into v_br from site_settings where key = 'main';
  if jsonb_typeof(v_br) = 'array' and jsonb_array_length(v_br) > 0 then
    if coalesce(p_sale->>'branch', '') = ''
       or not exists(select 1 from jsonb_array_elements(v_br) b where b->>'id' = p_sale->>'branch') then
      raise exception 'BRANCH';
    end if;
  end if;
  for it in select * from jsonb_array_elements(coalesce(p_sale->'items', '[]'::jsonb)) loop
    if coalesce(it->>'pid', '') = '' and it->>'kind' = 'sill' then continue; end if;
    select * into p from docs where col = 'products' and id = it->>'pid' and not deleted for update;
    if not found then raise exception 'NOPROD:%', it->>'name'; end if;
    if coalesce(p.data->>'category', '') <> 'Xizmat' then
      if coalesce((p.data->>'stock')::numeric, 0) < (it->>'qty')::numeric then
        raise exception 'STOCK:%', p.data->>'name';
      end if;
      update docs set data = jsonb_set(data, '{stock}', to_jsonb(coalesce((data->>'stock')::numeric, 0) - (it->>'qty')::numeric)),
                      updated_at = clock_timestamp()
       where col = 'products' and id = p.id;
    end if;
  end loop;
  select coalesce(max(nullif(regexp_replace(split_part(data->>'no', '-', 2), '\D', '', 'g'), '')::int), 0) into mx
    from docs where col = 'sales' and data->>'no' like v_y || '-%';
  v_no := v_y || '-' || lpad((mx + 1)::text, 4, '0');
  s := s || jsonb_build_object('no', v_no, 'sellerId', u->>'id');
  insert into docs(col, id, data) values ('sales', v_id, s);
  return s || jsonb_build_object('id', v_id);
end $function$;
