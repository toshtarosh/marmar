-- =====================================================================
-- Sayt va mijozlar ilovasi v3:
--   1) Yodgorlik konstruktori: buyurtmaga mijoz kiritgan yozuv (design) qo'shiladi
--   2) Yangiliklar va aksiyalar (site_news) — admin paneldan boshqariladi
--   3) Mijoz sharhlari (site_reviews) — admin tasdiqlagandan keyin saytda chiqadi
--   4) Buyurtmani kuzatish — buyurtma raqami + telefon bilan (site_order_lookup)
--   5) Narxlarni ommaviy o'zgartirish (site_bulk_price)
--   6) Ichki dastur saytdan kelgan arizada konstruktor yozuvini ham ko'radi
-- =====================================================================

-- ---------- 1. Konstruktor yozuvi buyurtmada ----------
alter table public.site_orders add column if not exists design jsonb;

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
  if (select count(*) from public.site_orders where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;

  select country into v_country from public.site_sessions where id = nullif(p->>'session_id','')::uuid;

  insert into public.site_orders(client_token,customer_id,name,phone,country,product_id,product_name,comment,attachments,source,lang,visitor_id,session_id,design)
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
    v_design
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

-- ---------- 2. Yangiliklar va aksiyalar ----------
create table if not exists public.site_news (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'news' check (kind in ('news', 'promo')),
  title_uz   text not null default '',
  title_ru   text not null default '',
  body_uz    text not null default '',
  body_ru    text not null default '',
  image      text not null default '',
  published  boolean not null default false,
  pinned     boolean not null default false,
  ends_at    date,                                   -- aksiya shu kundan keyin ko'rinmaydi
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index if not exists site_news_list_idx on public.site_news(published, pinned desc, created_at desc);
alter table public.site_news enable row level security;
drop policy if exists news_read on public.site_news;
drop policy if exists news_write on public.site_news;
create policy news_read on public.site_news for select to anon, authenticated
  using ((published and (ends_at is null or ends_at >= (now() at time zone 'Asia/Tashkent')::date)) or public.site_can('content'));
create policy news_write on public.site_news for all to authenticated
  using (public.site_can('content')) with check (public.site_can('content'));
drop trigger if exists site_news_touch on public.site_news;
create trigger site_news_touch before update on public.site_news for each row execute function public.site_touch_trg();
drop trigger if exists site_news_audit on public.site_news;
create trigger site_news_audit after insert or update or delete on public.site_news for each row execute function public.site_audit_trg();

-- ---------- 3. Mijoz sharhlari ----------
create table if not exists public.site_reviews (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  body       text not null,
  rating     smallint not null check (rating between 1 and 5),
  order_no   bigint,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reply      text not null default '',
  lang       text not null default 'uz',
  visitor_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create index if not exists site_reviews_status_idx on public.site_reviews(status, created_at desc);
alter table public.site_reviews enable row level security;
-- jadvalning o'zini faqat admin ko'radi; saytga tasdiqlanganlari site_reviews_public() orqali chiqadi
drop policy if exists reviews_admin_read on public.site_reviews;
drop policy if exists reviews_admin_update on public.site_reviews;
drop policy if exists reviews_admin_delete on public.site_reviews;
create policy reviews_admin_read on public.site_reviews for select to authenticated using (public.site_can('content'));
create policy reviews_admin_update on public.site_reviews for update to authenticated
  using (public.site_can('content')) with check (public.site_can('content'));
create policy reviews_admin_delete on public.site_reviews for delete to authenticated using (public.site_can('content'));
drop trigger if exists site_reviews_touch on public.site_reviews;
create trigger site_reviews_touch before update on public.site_reviews for each row execute function public.site_touch_trg();
drop trigger if exists site_reviews_audit on public.site_reviews;
create trigger site_reviews_audit after update or delete on public.site_reviews for each row execute function public.site_audit_trg();

-- Mijoz sharh qoldiradi (holati "kutilmoqda", admin tasdiqlaydi)
create or replace function public.site_review_submit(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_name text := btrim(coalesce(p->>'name', ''));
  v_body text := btrim(coalesce(p->>'body', ''));
  v_rating int := coalesce(nullif(p->>'rating', '')::int, 0);
  v_visitor uuid := nullif(p->>'visitor_id', '')::uuid;
  v_no bigint := nullif(regexp_replace(coalesce(p->>'order_no', ''), '\D', '', 'g'), '')::bigint;
begin
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'BAD_NAME'; end if;
  if length(v_body) < 10 or length(v_body) > 1000 then raise exception 'BAD_TEXT'; end if;
  if v_rating < 1 or v_rating > 5 then raise exception 'BAD_RATING'; end if;
  -- spamdan himoya
  if v_visitor is not null and (select count(*) from public.site_reviews where visitor_id = v_visitor and created_at > now() - interval '1 day') >= 3 then
    raise exception 'RATE_LIMIT';
  end if;
  if (select count(*) from public.site_reviews where status = 'pending' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'RATE_LIMIT';
  end if;
  if exists (select 1 from public.site_reviews where body = v_body and created_at > now() - interval '7 days') then
    raise exception 'DUPLICATE';
  end if;
  insert into public.site_reviews(name, body, rating, order_no, lang, visitor_id)
  values (v_name, v_body, v_rating, v_no, case when p->>'lang' = 'ru' then 'ru' else 'uz' end, v_visitor);
  return jsonb_build_object('ok', true);
end $$;

-- Saytda ko'rinadigan sharhlar (faqat tasdiqlangan; telefon va boshqa shaxsiy ma'lumot yo'q)
create or replace function public.site_reviews_public(p_limit int default 40)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'count', (select count(*) from public.site_reviews where status = 'approved'),
    'avg', (select round(avg(rating)::numeric, 1) from public.site_reviews where status = 'approved'),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'body', body, 'rating', rating,
                         'reply', reply, 'lang', lang, 'created_at', created_at) order by created_at desc)
                       from (select * from public.site_reviews where status = 'approved'
                              order by created_at desc limit least(greatest(coalesce(p_limit, 40), 1), 100)) r), '[]'::jsonb))
$$;

-- ---------- 4. Buyurtmani kuzatish (buyurtma raqami + telefon) ----------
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
    'has_design', o.design is not null,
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

-- ---------- 5. Narxlarni ommaviy o'zgartirish ----------
create or replace function public.site_bulk_price(p_category uuid, p_percent numeric, p_round int default 1000)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.site_can('products') then raise exception 'ROLE'; end if;
  if p_percent is null or p_percent = 0 or p_percent < -90 or p_percent > 500 then raise exception 'BAD_PERCENT'; end if;
  if coalesce(p_round, 0) not in (1, 100, 1000, 10000, 100000) then raise exception 'BAD_ROUND'; end if;
  update public.site_products
     set price = greatest(0, round(price * (1 + p_percent / 100.0) / p_round) * p_round)
   where price is not null and (p_category is null or category_id = p_category);
  get diagnostics n = row_count;
  perform public.site_audit_write('bulk_price', 'site_products', coalesce(p_category::text, 'all'), null,
          jsonb_build_object('percent', p_percent, 'round', p_round, 'count', n));
  return n;
end $$;

-- ---------- 6. Ichki dastur: saytdan kelgan arizalar (+ konstruktor yozuvi) ----------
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
      'created_at', o.created_at, 'note', o.admin_note, 'design', o.design) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

-- ---------- huquqlar ----------
grant execute on function public.site_review_submit(jsonb), public.site_reviews_public(int), public.site_order_lookup(bigint, text)
  to anon, authenticated;
revoke execute on function public.site_bulk_price(uuid, numeric, int) from public, anon;
grant execute on function public.site_bulk_price(uuid, numeric, int) to authenticated;
