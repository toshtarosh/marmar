-- =====================================================================
-- Padakolnik (deraza tokchasi) buyurtmalari
--   * saytdan kelgan arizada buyurtma turi (kind) va o'lchamlar (sill)
--   * kuzatish va ichki dastur buyurtma turini ko'radi
--   * ichki dasturda padakolnik savdosi: ombordan olinmaydigan qatorlar
--     (items[].kind = 'sill', pid bo'sh) — ombor qoldig'i o'zgarmaydi
-- Narxlar site_settings.value.sill ichida (admin panel → Sozlamalar → Padakolnik).
-- =====================================================================

alter table public.site_orders add column if not exists kind text not null default 'memorial';
alter table public.site_orders add column if not exists sill jsonb;
do $$ begin
  alter table public.site_orders add constraint site_orders_kind_chk check (kind in ('memorial', 'sill'));
exception when duplicate_object then null; end $$;

-- ---------- ariza qabul qilish: padakolnik o'lchamlari tozalanib saqlanadi ----------
create or replace function public.site_submit_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_token uuid := nullif(p->>'client_token','')::uuid;
  v_name  text := btrim(coalesce(p->>'name',''));
  v_phone text := regexp_replace(coalesce(p->>'phone',''), '[^0-9+]', '', 'g');
  v_row   public.site_orders;
  v_country text;
  v_files jsonb := coalesce(p->'attachments','[]'::jsonb);
  v_design jsonb := case when jsonb_typeof(p->'design') = 'object' then p->'design' end;
  v_sill_in jsonb := case when jsonb_typeof(p->'sill') = 'object' then p->'sill' end;
  v_sill jsonb;
  v_rows jsonb;
begin
  if v_token is null then raise exception 'BAD_TOKEN'; end if;
  select * into v_row from public.site_orders where client_token = v_token;
  if found then return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',true); end if;

  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'BAD_NAME'; end if;
  if length(regexp_replace(v_phone,'\D','','g')) < 9 or length(v_phone) > 20 then raise exception 'BAD_PHONE'; end if;
  if length(coalesce(p->>'comment','')) > 3000 then raise exception 'TOO_LONG'; end if;
  if v_design is not null and length(v_design::text) > 6000 then raise exception 'TOO_LONG'; end if;
  if jsonb_typeof(v_files) <> 'array' or jsonb_array_length(v_files) > 6 then raise exception 'TOO_MANY_FILES'; end if;
  if exists(select 1 from jsonb_array_elements_text(v_files) f where f !~ '^incoming/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$') then
    raise exception 'BAD_FILE';
  end if;

  -- padakolnik: faqat raqamli, chegaralangan o'lchamlar (sm) va soni
  if v_sill_in is not null then
    if jsonb_typeof(v_sill_in->'rows') <> 'array' or jsonb_array_length(v_sill_in->'rows') > 40 then raise exception 'BAD_SILL'; end if;
    select jsonb_agg(jsonb_build_object('l', x.l, 'w', x.w, 'q', x.q) order by x.n)
      into v_rows
      from (select n,
                   case when coalesce(r->>'l','') ~ '^\d{1,4}(\.\d{1,2})?$' then round((r->>'l')::numeric, 1) end as l,
                   case when coalesce(r->>'w','') ~ '^\d{1,3}(\.\d{1,2})?$' then round((r->>'w')::numeric, 1) end as w,
                   case when coalesce(r->>'q','') ~ '^\d{1,3}$' then (r->>'q')::int end as q
              from jsonb_array_elements(v_sill_in->'rows') with ordinality as t(r, n)) x
     where x.l between 1 and 1500 and x.w between 1 and 300 and x.q between 1 and 200;
    if v_rows is null then raise exception 'BAD_SILL'; end if;
    v_sill := jsonb_build_object(
      'stone', left(coalesce(v_sill_in->>'stone',''), 40), 'stone_name', left(coalesce(v_sill_in->>'stone_name',''), 60),
      'color', left(coalesce(v_sill_in->>'color',''), 40), 'color_name', left(coalesce(v_sill_in->>'color_name',''), 60),
      'edge',  left(coalesce(v_sill_in->>'edge',''), 40),  'edge_name',  left(coalesce(v_sill_in->>'edge_name',''), 60),
      'est', case when coalesce(v_sill_in->>'est','') ~ '^\d{1,12}$' then (v_sill_in->>'est')::bigint end,
      'rows', v_rows);
  end if;

  if (select count(*) from public.site_orders where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;

  select country into v_country from public.site_sessions where id = nullif(p->>'session_id','')::uuid;

  insert into public.site_orders(client_token,customer_id,name,phone,country,product_id,product_name,comment,attachments,source,lang,visitor_id,session_id,design,kind,sill)
  values (
    v_token, auth.uid(), v_name, v_phone, v_country,
    (select id from public.site_products where id = nullif(p->>'product_id','')::uuid),
    left(coalesce(p->>'product_name',''),200),
    coalesce(p->>'comment',''),
    v_files,
    coalesce((select source from public.site_sessions where id = nullif(p->>'session_id','')::uuid), 'direct'),
    case when p->>'lang' = 'ru' then 'ru' else 'uz' end,
    nullif(p->>'visitor_id','')::uuid,
    nullif(p->>'session_id','')::uuid,
    case when v_sill is null then v_design end,
    case when v_sill is null then 'memorial' else 'sill' end,
    v_sill
  )
  on conflict (client_token) do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.site_orders where client_token = v_token;
    return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',true);
  end if;

  update public.site_sessions set ordered = true where id = v_row.session_id;
  update public.site_visitors set ordered = true where id = v_row.visitor_id;

  return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',false);
end $$;

-- ---------- kuzatish: buyurtma turi ham qaytadi ----------
create or replace function public.site_order_lookup(p_no bigint, p_phone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.site_orders;
  s jsonb;
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9);
begin
  if p_no is null or length(v_digits) < 9 then raise exception 'BAD_INPUT'; end if;
  select * into o from public.site_orders
   where no = p_no and right(regexp_replace(phone, '\D', '', 'g'), 9) = v_digits;
  if o.id is null then
    perform pg_sleep(0.6);   -- raqam terib topishni sekinlashtiradi
    raise exception 'NOT_FOUND';
  end if;
  if coalesce(o.internal_sale, '') <> '' then
    select data into s from public.docs where col = 'sales' and data->>'no' = o.internal_sale and not deleted limit 1;
  end if;
  return jsonb_build_object(
    'no', o.no, 'status', o.status, 'created_at', o.created_at, 'product', o.product_name,
    'kind', o.kind, 'has_design', o.design is not null,
    'sill_rows', case when o.sill is null then null else jsonb_array_length(o.sill->'rows') end,
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.status_to, 'at', h.at) order by h.at)
                         from public.site_order_history h
                        where h.order_id = o.id and h.status_from is distinct from h.status_to), '[]'::jsonb),
    'sale', case when s is null then null else jsonb_build_object(
        'cancelled', coalesce(s->>'status', '') = 'cancelled',
        'design', s#>>'{design,status}', 'design_at', s#>>'{design,doneAt}',
        'install_needed', coalesce(s#>>'{install,needed}', 'false') = 'true',
        'install', s#>>'{install,status}', 'install_date', s#>>'{install,date}', 'install_at', s#>>'{install,doneAt}',
        'ready', s->>'ready', 'handover', s#>>'{handover,at}') end);
end $$;

-- ---------- ichki dastur: saytdan kelgan arizalar (tur va o'lchamlar bilan) ----------
create or replace function public.site_internal_orders(p_token text, p_limit int default 150)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; r jsonb;
begin
  if coalesce(p_token,'') = '' then raise exception 'AUTH'; end if;
  u := public._me(p_token);
  if coalesce(u->>'role','') not in ('admin','seller','supervisor') then raise exception 'ROLE'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', o.id, 'no', o.no, 'name', o.name, 'phone', o.phone, 'country', o.country,
      'product', o.product_name, 'comment', o.comment, 'files', jsonb_array_length(o.attachments),
      'source', o.source, 'status', o.status, 'sale', o.internal_sale,
      'created_at', o.created_at, 'note', o.admin_note, 'design', o.design,
      'kind', o.kind, 'sill', o.sill) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

-- ---------- savdo: padakolnik qatorlari ombordan olinmaydi ----------
create or replace function public.create_sale(p_token text, p_sale jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; it jsonb; p docs; v_y text := to_char(now() at time zone 'Asia/Tashkent', 'YYYY'); mx int; v_no text;
        v_id text := coalesce(nullif(p_sale->>'id', ''), gen_random_uuid()::text); s jsonb := p_sale - 'id';
begin
  u := _me(p_token);
  perform set_config('app.op', 'sale', true);
  if u->>'role' not in ('admin', 'seller') then raise exception 'ROLE'; end if;
  perform pg_advisory_xact_lock(777);
  if exists(select 1 from docs where col = 'sales' and id = v_id) then
    return (select data || jsonb_build_object('id', id) from docs where col = 'sales' and id = v_id);
  end if;
  for it in select * from jsonb_array_elements(coalesce(p_sale->'items', '[]'::jsonb)) loop
    -- buyurtma bo'yicha tayyorlanadigan padakolnik: ombordagi mahsulot emas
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
end $$;
