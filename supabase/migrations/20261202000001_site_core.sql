-- =====================================================================
-- MARMAR.uz — sayt va admin panel uchun asosiy jadvallar
-- Mavjud ichki dastur jadvallari va funksiyalariga TEGILMAYDI.
-- Hamma yangi obyektlar "site_" prefiksi bilan.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. ADMINLAR VA ROLLAR
-- ---------------------------------------------------------------------
create table if not exists public.site_admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  full_name  text not null default '',
  role       text not null check (role in ('super_admin','content_manager','order_manager','analytics_viewer')),
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid
);

-- Joriy foydalanuvchining roli (faol bo'lsa)
create or replace function public.site_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.site_admins where user_id = auth.uid() and active
$$;

-- Ruxsatlar xaritasi
--   content   : matnlar, rasmlar, bo'limlar
--   products  : mahsulotlar va kategoriyalar
--   orders    : buyurtmalar
--   analytics : statistika va tashrifchilar
--   settings  : sayt sozlamalari
--   users     : administratorlar
--   audit     : audit log
create or replace function public.site_can(p_perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select case role
      when 'super_admin'      then true
      when 'content_manager'  then p_perm in ('content','products')
      when 'order_manager'    then p_perm in ('orders')
      when 'analytics_viewer' then p_perm in ('analytics')
      else false end
    from public.site_admins where user_id = auth.uid() and active
  ), false)
$$;

create or replace function public.site_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.site_admins where user_id = auth.uid() and active)
$$;

-- Birinchi kirgan foydalanuvchi SUPER ADMIN bo'ladi (faqat birorta admin yo'q bo'lsa)
create or replace function public.site_claim_first_admin(p_name text default '')
returns text language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if auth.uid() is null then raise exception 'AUTH'; end if;
  perform pg_advisory_xact_lock(hashtext('site_claim_first_admin'));
  if exists(select 1 from public.site_admins) then raise exception 'EXISTS'; end if;
  select email into v_email from auth.users where id = auth.uid();
  if v_email is null then raise exception 'EMAIL_REQUIRED'; end if;
  insert into public.site_admins(user_id,email,full_name,role) values (auth.uid(), v_email, coalesce(p_name,''), 'super_admin');
  return 'super_admin';
end $$;

create or replace function public.site_has_admins()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.site_admins)
$$;

-- ---------------------------------------------------------------------
-- 2. AUDIT LOG
-- ---------------------------------------------------------------------
create table if not exists public.site_audit_log (
  id         bigserial primary key,
  at         timestamptz not null default now(),
  user_id    uuid,
  email      text,
  action     text not null,          -- login, insert, update, delete, publish ...
  entity     text not null,          -- jadval / bo'lim nomi
  entity_id  text,
  before     jsonb,
  after      jsonb
);
create index if not exists site_audit_log_at_idx on public.site_audit_log(at desc);

create or replace function public.site_audit_write(p_action text, p_entity text, p_entity_id text, p_before jsonb, p_after jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.site_audit_log(user_id,email,action,entity,entity_id,before,after)
  values (auth.uid(), (select email from public.site_admins where user_id = auth.uid()), p_action, p_entity, p_entity_id, p_before, p_after);
end $$;

-- Umumiy trigger: kim, qachon, nimani, qanday o'zgartirgani
create or replace function public.site_audit_trg()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_id text; v_before jsonb; v_after jsonb; k text;
begin
  if tg_op = 'DELETE' then v_before := to_jsonb(old); v_id := coalesce(v_before->>'id', v_before->>'key', v_before->>'user_id');
  elsif tg_op = 'INSERT' then v_after := to_jsonb(new); v_id := coalesce(v_after->>'id', v_after->>'key', v_after->>'user_id');
  else
    v_before := to_jsonb(old); v_after := to_jsonb(new);
    v_id := coalesce(v_after->>'id', v_after->>'key', v_after->>'user_id');
    -- faqat o'zgargan maydonlarni yozamiz
    for k in select jsonb_object_keys(v_after) loop
      if v_before->k is not distinct from v_after->k then
        v_before := v_before - k; v_after := v_after - k;
      end if;
    end loop;
    v_before := v_before - 'updated_at' - 'updated_by'; v_after := v_after - 'updated_at' - 'updated_by';
    -- jsonb ustunlarda (value, content, draft) faqat o'zgargan kalitlarni qoldiramiz
    declare c text; sk text; b jsonb; a jsonb; begin
      foreach c in array array['value','content','draft'] loop
        b := v_before->c; a := v_after->c;
        if jsonb_typeof(b) = 'object' and jsonb_typeof(a) = 'object' then
          for sk in select jsonb_object_keys(a) loop
            if b->sk is not distinct from a->sk then b := b - sk; a := a - sk; end if;
          end loop;
          v_before := jsonb_set(v_before, array[c], b); v_after := jsonb_set(v_after, array[c], a);
        end if;
      end loop;
    end;
    if v_after = '{}'::jsonb then return new; end if;
  end if;
  -- anonim (sayt mehmoni) amallari audit logga yozilmaydi
  if auth.uid() is null or not public.site_is_admin() then
    return coalesce(new, old);
  end if;
  perform public.site_audit_write(lower(tg_op), tg_table_name, v_id, v_before, v_after);
  return coalesce(new, old);
end $$;

-- Admin kirishini qayd qilish (frontend login'dan keyin chaqiradi)
create or replace function public.site_log_login()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.site_is_admin() then return; end if;
  perform public.site_audit_write('login','auth',auth.uid()::text,null,null);
end $$;

-- ---------------------------------------------------------------------
-- 3. SAYT SOZLAMALARI (draft -> publish)
-- ---------------------------------------------------------------------
create table if not exists public.site_settings (
  key        text primary key,         -- 'main'
  value      jsonb not null default '{}'::jsonb,   -- e'lon qilingan
  draft      jsonb,                                -- e'lon qilinmagan o'zgarishlar
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- 4. SAYT BO'LIMLARI (CMS)
-- ---------------------------------------------------------------------
create table if not exists public.site_sections (
  id         uuid primary key default gen_random_uuid(),
  key        text unique not null,     -- hero, about, products, gallery, process, contact, custom-xxx
  type       text not null check (type in ('hero','about','products','gallery','process','contact','custom')),
  sort       int not null default 0,
  enabled    boolean not null default true,
  content    jsonb not null default '{}'::jsonb,   -- e'lon qilingan
  draft      jsonb,                                -- qoralama (preview uchun)
  draft_sort int,
  draft_enabled boolean,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- UI matnlari (tugmalar, forma yorliqlari va h.k.)
create table if not exists public.site_texts (
  key        text primary key,
  grp        text not null default 'general',
  uz         text not null default '',
  ru         text not null default '',
  uz_draft   text,
  ru_draft   text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- 5. RASMLAR KUTUBXONASI
-- ---------------------------------------------------------------------
create table if not exists public.site_media (
  id         uuid primary key default gen_random_uuid(),
  path       text not null unique,     -- storage ichidagi yo'l
  url        text not null,
  folder     text not null default 'general',   -- general, hero, product, gallery, logo
  alt_uz     text not null default '',
  alt_ru     text not null default '',
  width      int,
  height     int,
  in_gallery boolean not null default false,
  sort       int not null default 0,
  created_at timestamptz not null default now(),
  updated_by uuid
);

-- ---------------------------------------------------------------------
-- 6. MAHSULOTLAR
-- ---------------------------------------------------------------------
create table if not exists public.site_categories (
  id      uuid primary key default gen_random_uuid(),
  slug    text unique not null,
  name_uz text not null,
  name_ru text not null,
  sort    int not null default 0,
  visible boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

create table if not exists public.site_products (
  id          uuid primary key default gen_random_uuid(),
  category_id uuid references public.site_categories(id) on delete set null,
  name_uz     text not null,
  name_ru     text not null default '',
  desc_uz     text not null default '',
  desc_ru     text not null default '',
  price       numeric(14,2),            -- null = "narxi kelishiladi"
  images      jsonb not null default '[]'::jsonb,   -- ["https://...", ...]
  visible     boolean not null default true,
  featured    boolean not null default false,
  sort        int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
create index if not exists site_products_cat_idx on public.site_products(category_id, sort);

-- ---------------------------------------------------------------------
-- 7. MIJOZLAR (SMS orqali ro'yxatdan o'tganlar)
-- ---------------------------------------------------------------------
create table if not exists public.site_customers (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  phone      text not null,
  full_name  text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. BUYURTMALAR
-- ---------------------------------------------------------------------
create sequence if not exists public.site_orders_no_seq start 1001;

create table if not exists public.site_orders (
  id            uuid primary key default gen_random_uuid(),
  no            bigint not null unique default nextval('public.site_orders_no_seq'),
  client_token  uuid not null unique,     -- takroriy yuborishdan himoya
  customer_id   uuid references auth.users(id) on delete set null,
  name          text not null,
  phone         text not null,
  country       text,
  product_id    uuid references public.site_products(id) on delete set null,
  product_name  text not null default '',
  comment       text not null default '',
  attachments   jsonb not null default '[]'::jsonb,   -- storage yo'llari
  source        text not null default 'direct',       -- google, telegram, instagram, direct...
  lang          text not null default 'uz',
  visitor_id    uuid,
  session_id    uuid,
  status        text not null default 'new' check (status in
                 ('new','accepted','contacted','estimating','production','ready','installed','completed','cancelled')),
  internal_sale text,                    -- ichki dasturdagi savdo raqami (bog'langanda)
  admin_note    text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  updated_by    uuid
);
create index if not exists site_orders_created_idx on public.site_orders(created_at desc);
create index if not exists site_orders_status_idx on public.site_orders(status);
create index if not exists site_orders_phone_idx on public.site_orders(phone, created_at desc);

create table if not exists public.site_order_history (
  id          bigserial primary key,
  order_id    uuid not null references public.site_orders(id) on delete cascade,
  status_from text,
  status_to   text not null,
  note        text not null default '',
  by_user     uuid,
  by_name     text,
  at          timestamptz not null default now()
);
create index if not exists site_order_history_order_idx on public.site_order_history(order_id, at);

-- Holat o'zgarishini tarixga yozish
create or replace function public.site_orders_history_trg()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.site_order_history(order_id,status_from,status_to,note,by_name)
    values (new.id, null, new.status, 'Saytdan tushdi', 'Sayt');
  elsif new.status is distinct from old.status then
    insert into public.site_order_history(order_id,status_from,status_to,by_user,by_name,note)
    values (new.id, old.status, new.status, auth.uid(),
            coalesce((select coalesce(nullif(full_name,''),email) from public.site_admins where user_id = auth.uid()),
                     current_setting('marmar.actor', true), 'Tizim'),
            coalesce(current_setting('marmar.note', true), ''));
  end if;
  return new;
end $$;

-- Mijoz saytdan buyurtma yuboradi (anon ham, ro'yxatdan o'tgan ham)
create or replace function public.site_submit_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_token uuid := nullif(p->>'client_token','')::uuid;
  v_name  text := btrim(coalesce(p->>'name',''));
  v_phone text := regexp_replace(coalesce(p->>'phone',''), '[^0-9+]', '', 'g');
  v_row   public.site_orders;
  v_country text;
  v_files jsonb := coalesce(p->'attachments','[]'::jsonb);
begin
  if v_token is null then raise exception 'BAD_TOKEN'; end if;
  -- takroriy yuborish: o'sha buyurtmani qaytaramiz
  select * into v_row from public.site_orders where client_token = v_token;
  if found then return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',true); end if;

  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'BAD_NAME'; end if;
  if length(regexp_replace(v_phone,'\D','','g')) < 9 or length(v_phone) > 20 then raise exception 'BAD_PHONE'; end if;
  if length(coalesce(p->>'comment','')) > 3000 then raise exception 'TOO_LONG'; end if;
  if jsonb_typeof(v_files) <> 'array' or jsonb_array_length(v_files) > 6 then raise exception 'TOO_MANY_FILES'; end if;
  -- fayl yo'llari faqat order-uploads/incoming/ ichida bo'lishi kerak
  if exists(select 1 from jsonb_array_elements_text(v_files) f where f !~ '^incoming/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$') then
    raise exception 'BAD_FILE';
  end if;
  -- spamdan himoya: bir telefondan 1 soatda 5 tadan ko'p emas
  if (select count(*) from public.site_orders where phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;

  select country into v_country from public.site_sessions where id = nullif(p->>'session_id','')::uuid;

  insert into public.site_orders(client_token,customer_id,name,phone,country,product_id,product_name,comment,attachments,source,lang,visitor_id,session_id)
  values (
    v_token, auth.uid(), v_name, v_phone, v_country,
    (select id from public.site_products where id = nullif(p->>'product_id','')::uuid),
    left(coalesce(p->>'product_name',''),200),
    coalesce(p->>'comment',''),
    v_files,
    coalesce((select source from public.site_sessions where id = nullif(p->>'session_id','')::uuid), 'direct'),
    case when p->>'lang' = 'ru' then 'ru' else 'uz' end,
    nullif(p->>'visitor_id','')::uuid,
    nullif(p->>'session_id','')::uuid
  )
  on conflict (client_token) do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.site_orders where client_token = v_token;
    return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',true);
  end if;

  -- tashrifni "buyurtma bergan" deb belgilash
  update public.site_sessions set ordered = true where id = v_row.session_id;
  update public.site_visitors set ordered = true where id = v_row.visitor_id;

  return jsonb_build_object('id',v_row.id,'no',v_row.no,'duplicate',false);
end $$;

-- Admin: holatni izoh bilan o'zgartirish (izoh tarixga yoziladi)
create or replace function public.site_order_set_status(p_id uuid, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.site_can('orders') then raise exception 'ROLE'; end if;
  if p_status not in ('new','accepted','contacted','estimating','production','ready','installed','completed','cancelled') then
    raise exception 'BAD_STATUS';
  end if;
  perform set_config('marmar.note', left(coalesce(p_note,''),500), true);
  if (select status from public.site_orders where id = p_id) = p_status then
    -- holat o'zgarmadi, faqat izoh
    if coalesce(p_note,'') <> '' then
      insert into public.site_order_history(order_id,status_from,status_to,note,by_user,by_name)
      values (p_id, p_status, p_status, left(p_note,500), auth.uid(),
              (select coalesce(nullif(full_name,''),email) from public.site_admins where user_id = auth.uid()));
    end if;
    return;
  end if;
  update public.site_orders set status = p_status where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;

-- Ro'yxatdan o'tgan mijoz o'z buyurtmalarini ko'radi
create or replace function public.site_my_orders()
returns setof jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id',id,'no',no,'product_name',product_name,'status',status,'created_at',created_at)
  from public.site_orders
  where auth.uid() is not null
    and (customer_id = auth.uid()
         -- SMS bilan tasdiqlangan telefon raqamiga yuborilgan oldingi buyurtmalar ham
         or regexp_replace(phone,'\D','','g') = (select nullif(regexp_replace(coalesce(u.phone,''),'\D','','g'),'') from auth.users u where u.id = auth.uid()))
  order by created_at desc limit 50
$$;

-- ---------------------------------------------------------------------
-- 9. TASHRIFCHILAR ANALITIKASI (IP manzil SAQLANMAYDI)
-- ---------------------------------------------------------------------
create table if not exists public.site_visitors (
  id         uuid primary key,           -- brauzerdagi tasodifiy ID (ism emas!)
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  country    text,
  city       text,
  device     text,
  os         text,
  browser    text,
  visits     int not null default 1,
  ordered    boolean not null default false
);

create table if not exists public.site_sessions (
  id          uuid primary key,
  visitor_id  uuid not null references public.site_visitors(id) on delete cascade,
  started_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  country     text,
  city        text,
  device      text,               -- mobile / desktop / tablet
  os          text,
  browser     text,
  source      text not null default 'direct',
  referrer    text,
  landing     text,
  lang        text,
  pages       int not null default 0,
  active_sec  int not null default 0,
  ordered     boolean not null default false
);
create index if not exists site_sessions_started_idx on public.site_sessions(started_at desc);
create index if not exists site_sessions_visitor_idx on public.site_sessions(visitor_id);

create table if not exists public.site_pageviews (
  id          bigserial primary key,
  session_id  uuid not null references public.site_sessions(id) on delete cascade,
  visitor_id  uuid not null,
  path        text not null,
  product_id  uuid,
  at          timestamptz not null default now(),
  active_sec  int not null default 0
);
create index if not exists site_pageviews_at_idx on public.site_pageviews(at desc);
create index if not exists site_pageviews_session_idx on public.site_pageviews(session_id, at);
create index if not exists site_pageviews_product_idx on public.site_pageviews(product_id, at) where product_id is not null;

-- Faqat server (/api/track, service_role) chaqiradi.
-- p: {t:'view'|'ping', visitor_id, session_id, path, product_id, source, referrer, lang, active_sec,
--     device, os, browser, country, city}
create or replace function public.site_track(p jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_vid uuid := nullif(p->>'visitor_id','')::uuid;
  v_sid uuid := nullif(p->>'session_id','')::uuid;
  v_sec int  := least(greatest(coalesce((p->>'active_sec')::int,0),0),120);
  v_path text := left(coalesce(p->>'path','/'),300);
  v_new_session boolean;
begin
  if v_vid is null or v_sid is null then return; end if;
  if v_path like '/admin%' then return; end if;

  if p->>'t' = 'ping' then
    update public.site_sessions set active_sec = active_sec + v_sec, last_seen = now() where id = v_sid and visitor_id = v_vid;
    update public.site_pageviews set active_sec = active_sec + v_sec
      where id = (select id from public.site_pageviews where session_id = v_sid and path = v_path order by at desc limit 1);
    return;
  end if;

  insert into public.site_visitors(id,country,city,device,os,browser)
  values (v_vid, p->>'country', p->>'city', p->>'device', p->>'os', p->>'browser')
  on conflict (id) do update set last_seen = now(),
     country = coalesce(excluded.country, site_visitors.country),
     city = coalesce(excluded.city, site_visitors.city),
     device = excluded.device, os = excluded.os, browser = excluded.browser;

  v_new_session := not exists(select 1 from public.site_sessions where id = v_sid);
  if v_new_session then
    insert into public.site_sessions(id,visitor_id,country,city,device,os,browser,source,referrer,landing,lang)
    values (v_sid, v_vid, p->>'country', p->>'city', p->>'device', p->>'os', p->>'browser',
            left(coalesce(nullif(p->>'source',''),'direct'),40), left(p->>'referrer',300), v_path, p->>'lang')
    on conflict (id) do nothing;
    update public.site_visitors set visits = visits + 1 where id = v_vid and first_seen < now() - interval '5 seconds';
  end if;

  insert into public.site_pageviews(session_id,visitor_id,path,product_id)
  values (v_sid, v_vid, v_path, (select id from public.site_products where id = nullif(p->>'product_id','')::uuid));
  update public.site_sessions set pages = pages + 1, last_seen = now() where id = v_sid;
end $$;

revoke all on function public.site_track(jsonb) from public, anon, authenticated;
grant execute on function public.site_track(jsonb) to service_role;

-- Eski analitikani tozalash (maxfiylik: saqlash muddati sozlamalardan)
create or replace function public.site_purge_analytics(p_days int default 365)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.site_sessions where started_at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  delete from public.site_visitors v where last_seen < now() - make_interval(days => p_days)
    and not exists(select 1 from public.site_sessions s where s.visitor_id = v.id);
  return n;
end $$;
revoke all on function public.site_purge_analytics(int) from public, anon, authenticated;
grant execute on function public.site_purge_analytics(int) to service_role;

-- ---------------------------------------------------------------------
-- 10. STATISTIKA (dashboard uchun bitta so'rov)
-- ---------------------------------------------------------------------
create or replace function public.site_stats(p_from timestamptz, p_to timestamptz, p_tz text default 'Asia/Tashkent')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb; v_today timestamptz := date_trunc('day', now() at time zone p_tz) at time zone p_tz;
begin
  if not (public.site_can('analytics') or public.site_can('orders')) then raise exception 'ROLE'; end if;
  select jsonb_build_object(
    'visitors_today', (select count(distinct visitor_id) from site_sessions where started_at >= v_today),
    'visitors_total', (select count(*) from site_visitors),
    'visitors',       (select count(distinct visitor_id) from site_sessions where started_at between p_from and p_to),
    'sessions',       (select count(*) from site_sessions where started_at between p_from and p_to),
    'pageviews',      (select count(*) from site_pageviews where at between p_from and p_to),
    'avg_active_sec', (select coalesce(round(avg(active_sec)),0) from site_sessions where started_at between p_from and p_to),
    'converted',      (select count(*) from site_sessions where ordered and started_at between p_from and p_to),
    'orders_today',   (select count(*) from site_orders where created_at >= v_today),
    'orders_total',   (select count(*) from site_orders),
    'orders',         (select count(*) from site_orders where created_at between p_from and p_to),
    'orders_new',     (select count(*) from site_orders where status = 'new'),
    'orders_progress',(select count(*) from site_orders where status in ('accepted','contacted','estimating','production','ready','installed')),
    'orders_done',    (select count(*) from site_orders where status = 'completed'),
    'orders_cancelled',(select count(*) from site_orders where status = 'cancelled'),
    'devices', coalesce((select jsonb_object_agg(d, c) from (select coalesce(device,'unknown') d, count(*) c from site_sessions where started_at between p_from and p_to group by 1) x), '{}'::jsonb),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('country',country,'sessions',c,'orders',o) order by c desc) from (
        select coalesce(country,'??') country, count(*) c, count(*) filter (where ordered) o
        from site_sessions where started_at between p_from and p_to group by 1 order by 2 desc limit 30) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('source',source,'sessions',c) order by c desc) from (
        select source, count(*) c from site_sessions where started_at between p_from and p_to group by 1 order by 2 desc limit 10) x), '[]'::jsonb),
    'top_pages', coalesce((select jsonb_agg(jsonb_build_object('path',path,'views',c) order by c desc) from (
        select path, count(*) c from site_pageviews where at between p_from and p_to group by 1 order by 2 desc limit 10) x), '[]'::jsonb),
    'top_products', coalesce((select jsonb_agg(jsonb_build_object('id',x.product_id,'name',coalesce(sp.name_uz,'—'),'views',x.c,'orders',coalesce(o.c,0)) order by x.c desc) from (
        select product_id, count(*) c from site_pageviews where product_id is not null and at between p_from and p_to group by 1 order by 2 desc limit 10) x
        left join site_products sp on sp.id = x.product_id
        left join (select product_id, count(*) c from site_orders where created_at between p_from and p_to group by 1) o on o.product_id = x.product_id), '[]'::jsonb),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day',d,'visitors',v,'orders',o) order by d) from (
        select g::date d,
          (select count(distinct visitor_id) from site_sessions s where (s.started_at at time zone p_tz)::date = g::date) v,
          (select count(*) from site_orders so where (so.created_at at time zone p_tz)::date = g::date) o
        from generate_series((p_from at time zone p_tz)::date, (p_to at time zone p_tz)::date, interval '1 day') g) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- ---------------------------------------------------------------------
-- 11. QORALAMANI E'LON QILISH (preview -> publish)
-- ---------------------------------------------------------------------
create or replace function public.site_publish()
returns jsonb language plpgsql security definer set search_path = public as $$
declare n_sec int; n_txt int; n_set int;
begin
  if not public.site_can('content') then raise exception 'ROLE'; end if;
  update public.site_sections set content = coalesce(draft, content), sort = coalesce(draft_sort, sort),
         enabled = coalesce(draft_enabled, enabled), draft = null, draft_sort = null, draft_enabled = null
   where draft is not null or draft_sort is not null or draft_enabled is not null;
  get diagnostics n_sec = row_count;
  update public.site_texts set uz = coalesce(uz_draft, uz), ru = coalesce(ru_draft, ru), uz_draft = null, ru_draft = null
   where uz_draft is not null or ru_draft is not null;
  get diagnostics n_txt = row_count;
  n_set := 0;
  if public.site_can('settings') then
    update public.site_settings set value = draft, draft = null where draft is not null;
    get diagnostics n_set = row_count;
  end if;
  perform public.site_audit_write('publish','site',null,null,jsonb_build_object('sections',n_sec,'texts',n_txt,'settings',n_set));
  return jsonb_build_object('sections',n_sec,'texts',n_txt,'settings',n_set);
end $$;

create or replace function public.site_discard_drafts()
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.site_can('content') then raise exception 'ROLE'; end if;
  update public.site_sections set draft = null, draft_sort = null, draft_enabled = null
   where draft is not null or draft_sort is not null or draft_enabled is not null;
  -- hali e'lon qilinmagan yangi bo'limlar (content bo'sh) o'chiriladi
  delete from public.site_sections where type = 'custom' and content = '{}'::jsonb;
  update public.site_texts set uz_draft = null, ru_draft = null where uz_draft is not null or ru_draft is not null;
  perform public.site_audit_write('discard_drafts','site',null,null,null);
end $$;

-- =====================================================================
-- TRIGGERLAR
-- =====================================================================
create or replace function public.site_touch_trg()
returns trigger language plpgsql as $$
begin new.updated_at := now(); new.updated_by := coalesce(auth.uid(), new.updated_by); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['site_settings','site_sections','site_texts','site_categories','site_products','site_orders'] loop
    execute format('drop trigger if exists %I on public.%I', t||'_touch', t);
    execute format('create trigger %I before update on public.%I for each row execute function public.site_touch_trg()', t||'_touch', t);
  end loop;
  foreach t in array array['site_admins','site_settings','site_sections','site_texts','site_media','site_categories','site_products','site_orders'] loop
    execute format('drop trigger if exists %I on public.%I', t||'_audit', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.site_audit_trg()', t||'_audit', t);
  end loop;
end $$;

drop trigger if exists site_orders_history on public.site_orders;
create trigger site_orders_history after insert or update of status on public.site_orders
  for each row execute function public.site_orders_history_trg();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.site_admins        enable row level security;
alter table public.site_audit_log     enable row level security;
alter table public.site_settings      enable row level security;
alter table public.site_sections      enable row level security;
alter table public.site_texts         enable row level security;
alter table public.site_media         enable row level security;
alter table public.site_categories    enable row level security;
alter table public.site_products      enable row level security;
alter table public.site_customers     enable row level security;
alter table public.site_orders        enable row level security;
alter table public.site_order_history enable row level security;
alter table public.site_visitors      enable row level security;
alter table public.site_sessions      enable row level security;
alter table public.site_pageviews     enable row level security;

-- eski siyosatlarni tozalash (qayta ishga tushirish xavfsiz bo'lishi uchun)
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname='public' and tablename like 'site\_%' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- adminlar
create policy admins_self_read  on public.site_admins for select to authenticated using (user_id = auth.uid() or public.site_can('users'));
create policy admins_manage     on public.site_admins for update to authenticated using (public.site_can('users')) with check (public.site_can('users'));
create policy admins_delete     on public.site_admins for delete to authenticated using (public.site_can('users') and user_id <> auth.uid());
-- (yangi admin faqat server /api/admin-users orqali qo'shiladi)

-- audit
create policy audit_read on public.site_audit_log for select to authenticated using (public.site_can('audit'));

-- sozlamalar: hamma o'qiydi (value), faqat settings huquqi yozadi.
create policy settings_read  on public.site_settings for select to anon, authenticated using (true);
create policy settings_write on public.site_settings for all to authenticated using (public.site_can('settings')) with check (public.site_can('settings'));

-- bo'limlar va matnlar
create policy sections_read  on public.site_sections for select to anon, authenticated using (true);
create policy sections_write on public.site_sections for all to authenticated using (public.site_can('content')) with check (public.site_can('content'));
create policy texts_read     on public.site_texts for select to anon, authenticated using (true);
create policy texts_write    on public.site_texts for all to authenticated using (public.site_can('content')) with check (public.site_can('content'));

-- rasmlar
create policy media_read  on public.site_media for select to anon, authenticated using (true);
create policy media_write on public.site_media for all to authenticated using (public.site_can('content') or public.site_can('products') or public.site_can('settings'))
  with check (public.site_can('content') or public.site_can('products') or public.site_can('settings'));

-- kategoriyalar va mahsulotlar: mehmon faqat ko'rinadiganlarni ko'radi
create policy cats_read  on public.site_categories for select to anon, authenticated using (visible or public.site_can('products'));
create policy cats_write on public.site_categories for all to authenticated using (public.site_can('products')) with check (public.site_can('products'));
create policy prod_read  on public.site_products for select to anon, authenticated using (visible or public.site_can('products'));
create policy prod_write on public.site_products for all to authenticated using (public.site_can('products')) with check (public.site_can('products'));

-- mijozlar
create policy cust_self   on public.site_customers for select to authenticated using (user_id = auth.uid() or public.site_can('orders'));
create policy cust_insert on public.site_customers for insert to authenticated with check (user_id = auth.uid());
create policy cust_update on public.site_customers for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- buyurtmalar: yaratish faqat site_submit_order() orqali
create policy orders_read   on public.site_orders for select to authenticated using (public.site_can('orders'));
create policy orders_update on public.site_orders for update to authenticated using (public.site_can('orders')) with check (public.site_can('orders'));
create policy orders_delete on public.site_orders for delete to authenticated using (public.site_role() = 'super_admin');
create policy ohist_read    on public.site_order_history for select to authenticated using (public.site_can('orders'));
create policy ohist_insert  on public.site_order_history for insert to authenticated with check (public.site_can('orders'));

-- analitika: faqat o'qish (yozish /api/track orqali)
create policy vis_read  on public.site_visitors  for select to authenticated using (public.site_can('analytics'));
create policy ses_read  on public.site_sessions  for select to authenticated using (public.site_can('analytics'));
create policy pv_read   on public.site_pageviews for select to authenticated using (public.site_can('analytics'));

-- =====================================================================
-- GRANTS
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select on public.site_settings, public.site_sections, public.site_texts, public.site_media,
                public.site_categories, public.site_products to anon, authenticated;
grant insert, update, delete on public.site_settings, public.site_sections, public.site_texts, public.site_media,
                public.site_categories, public.site_products to authenticated;
grant select, update, delete on public.site_admins, public.site_orders to authenticated;
grant select, insert on public.site_order_history to authenticated;
grant select on public.site_audit_log, public.site_visitors, public.site_sessions, public.site_pageviews to authenticated;
grant select, insert, update on public.site_customers to authenticated;
grant usage, select on sequence public.site_order_history_id_seq to authenticated;

grant execute on function public.site_submit_order(jsonb) to anon, authenticated;
grant execute on function public.site_my_orders() to authenticated;
grant execute on function public.site_stats(timestamptz,timestamptz,text) to authenticated;
grant execute on function public.site_claim_first_admin(text) to authenticated;
grant execute on function public.site_has_admins() to anon, authenticated;
grant execute on function public.site_log_login() to authenticated;
grant execute on function public.site_can(text) to authenticated;
grant execute on function public.site_publish() to authenticated;
grant execute on function public.site_order_set_status(uuid,text,text) to authenticated;
grant execute on function public.site_discard_drafts() to authenticated;
grant execute on function public.site_role() to authenticated;
revoke execute on function public.site_audit_write(text,text,text,jsonb,jsonb) from public, anon, authenticated;

-- =====================================================================
-- STORAGE
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/svg+xml','image/x-icon','image/vnd.microsoft.icon'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-uploads', 'order-uploads', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;

drop policy if exists site_media_read   on storage.objects;
drop policy if exists site_media_write  on storage.objects;
drop policy if exists site_media_update on storage.objects;
drop policy if exists site_media_delete on storage.objects;
drop policy if exists order_uploads_insert on storage.objects;
drop policy if exists order_uploads_read   on storage.objects;

create policy site_media_read on storage.objects for select to anon, authenticated using (bucket_id = 'site-media');
create policy site_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and (public.site_can('content') or public.site_can('products') or public.site_can('settings')));
create policy site_media_update on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and (public.site_can('content') or public.site_can('products') or public.site_can('settings')));
create policy site_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and (public.site_can('content') or public.site_can('products') or public.site_can('settings')));

-- mijoz faqat yuklay oladi (ko'ra olmaydi); fayl nomi tasodifiy papkada
create policy order_uploads_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'order-uploads' and name ~ '^incoming/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$');
create policy order_uploads_read on storage.objects for select to authenticated
  using (bucket_id = 'order-uploads' and public.site_can('orders'));

-- =====================================================================
-- REALTIME (yangi buyurtma bildirishnomasi)
-- =====================================================================
do $$ begin
  begin
    alter publication supabase_realtime add table public.site_orders;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end $$;
