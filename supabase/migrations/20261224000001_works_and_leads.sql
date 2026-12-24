-- 1) TOPSHIRILGAN ISH -> SAYTGA
--    Xodim tayyor ish rasmini yuklaydi. Asl rasm YOPIQ jadvalda (work_photos) turadi — unda marhum ismi va
--    portreti bo'lishi mumkin. Admin ko'rib chiqib, kerak bo'lsa ism/portretni yashirgan nusxasini chiqaradi:
--    faqat o'sha tayyor nusxa site-media'ga tushadi va site_media.in_gallery orqali "Bajarilgan ishlar"da ko'rinadi.
--    Savdoda "work" kaliti: {ids, st: wait|pub|off, by, at, consent, media, reviewAt ...}; patch_doc uni o'zgartira olmaydi.
-- 2) MUROJAATLAR DAFTARI
--    docs.col = 'leads'. Narx so'rab, hali olmagan mijozlar. O'rnatuvchiga ko'rinmaydi.
-- Mavjud ma'lumotlar o'zgartirilmaydi.

-- ---------------------------------------------------------------- ish rasmlari
create table if not exists public.work_photos (
  id text primary key,
  sale_id text not null,
  uid text not null,
  at timestamptz not null default clock_timestamp(),
  mime text not null,
  w int, h int,
  data text not null
);
create index if not exists work_photos_sale_idx on public.work_photos(sale_id);
alter table public.work_photos enable row level security;  -- siyosat yo'q: faqat quyidagi funksiyalar orqali
revoke all on public.work_photos from anon, authenticated;

-- kim rasm qo'sha oladi: admin, savdoni yozgan sotuvchi, o'rnatgan usta
create or replace function public._work_can(u jsonb, d jsonb)
returns boolean language sql immutable set search_path = public as $$
  select coalesce(u->>'role', '') = 'admin'
      or (coalesce(u->>'role', '') in ('seller', 'operator', 'installer')
          and (coalesce(d->>'sellerId', '') = u->>'id' or coalesce(d#>>'{install,installerId}', '') = u->>'id'))
$$;

create or replace function public.work_photo_add(p_token text, p_sale text, p_data text, p_mime text, p_w int default null, p_h int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; w jsonb; v_id text := replace(gen_random_uuid()::text, '-', ''); v_ids jsonb;
begin
  u := _me(p_token);
  select data into d from docs where col = 'sales' and id = p_sale and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  if not _work_can(u, d) then raise exception 'ROLE'; end if;
  if coalesce(d->>'status', '') = 'cancelled' then raise exception 'CANCELLED'; end if;
  if coalesce(p_mime, '') not in ('image/jpeg', 'image/png', 'image/webp') then raise exception 'NOT_IMAGE'; end if;
  if coalesce(p_data, '') = '' then raise exception 'EMPTY'; end if;
  if length(p_data) > 4000000 then raise exception 'TOO_BIG'; end if;
  w := case when jsonb_typeof(d->'work') = 'object' then d->'work' else '{}'::jsonb end;
  v_ids := case when jsonb_typeof(w->'ids') = 'array' then w->'ids' else '[]'::jsonb end;
  if jsonb_array_length(v_ids) >= 6 then raise exception 'MAX_PHOTOS'; end if;
  insert into work_photos(id, sale_id, uid, mime, w, h, data) values (v_id, p_sale, u->>'id', p_mime, p_w, p_h, p_data);
  w := w || jsonb_build_object('ids', v_ids || to_jsonb(v_id), 'st', 'wait', 'by', u->>'id', 'at', clock_timestamp());
  update docs set data = d || jsonb_build_object('work', w), updated_at = clock_timestamp() where col = 'sales' and id = p_sale;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.work_photo_get(p_token text, p_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; r record;
begin
  u := _me(p_token);
  select p.sale_id, p.mime, p.data, p.w, p.h into r from work_photos p where p.id = p_id;
  if not found then raise exception 'GONE'; end if;
  select data into d from docs where col = 'sales' and id = r.sale_id and not deleted;
  if d is null or not (_work_can(u, d) or u->>'role' = 'supervisor') then raise exception 'ROLE'; end if;
  return jsonb_build_object('data', r.data, 'mime', r.mime, 'w', r.w, 'h', r.h);
end $$;

create or replace function public.work_photo_del(p_token text, p_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; w jsonb; v_sale text; v_uid text; v_ids jsonb;
begin
  u := _me(p_token);
  select sale_id, uid into v_sale, v_uid from work_photos where id = p_id;
  if v_sale is null then raise exception 'GONE'; end if;
  select data into d from docs where col = 'sales' and id = v_sale and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  w := case when jsonb_typeof(d->'work') = 'object' then d->'work' else '{}'::jsonb end;
  -- xodim faqat o'zi qo'shgan, hali saytga chiqmagan rasmni o'chiradi; admin — istalganini
  if not (u->>'role' = 'admin' or (_work_can(u, d) and v_uid = u->>'id' and coalesce(w->>'st', '') <> 'pub')) then raise exception 'ROLE'; end if;
  delete from work_photos where id = p_id;
  v_ids := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb)
              from jsonb_array_elements(case when jsonb_typeof(w->'ids') = 'array' then w->'ids' else '[]'::jsonb end) with ordinality t(x, i)
             where x <> to_jsonb(p_id));
  w := w || jsonb_build_object('ids', v_ids);
  if jsonb_array_length(v_ids) = 0 and coalesce(w->>'st', '') = 'wait' then w := w - 'st'; end if;
  update docs set data = d || jsonb_build_object('work', w), updated_at = clock_timestamp() where col = 'sales' and id = v_sale;
  return '{"ok":true}'::jsonb;
end $$;

-- oila roziligi va "sharh so'raldi" belgisi
create or replace function public.work_set(p_token text, p_sale text, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; w jsonb;
begin
  u := _me(p_token);
  if jsonb_typeof(p_patch) is distinct from 'object' or exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('consent', 'review')) then
    raise exception 'COL';
  end if;
  select data into d from docs where col = 'sales' and id = p_sale and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  if not _work_can(u, d) then raise exception 'ROLE'; end if;
  w := case when jsonb_typeof(d->'work') = 'object' then d->'work' else '{}'::jsonb end;
  if p_patch ? 'consent' then
    if coalesce(p_patch->>'consent', '') not in ('yes', 'no') then raise exception 'COL'; end if;
    w := w || jsonb_build_object('consent', p_patch->>'consent', 'consentBy', u->>'id', 'consentAt', clock_timestamp());
  end if;
  if p_patch ? 'review' then
    w := w || jsonb_build_object('reviewBy', u->>'id', 'reviewAt', clock_timestamp());
  end if;
  update docs set data = d || jsonb_build_object('work', w), updated_at = clock_timestamp() where col = 'sales' and id = p_sale;
  return '{"ok":true}'::jsonb;
end $$;

-- admin: tayyor (yashirilgan) nusxalarni galereyaga chiqarish
create or replace function public.work_publish(p_token text, p_sale text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; w jsonb; it jsonb; v_url text; v_path text; v_mid uuid; v_media jsonb := '[]'::jsonb;
        c_base constant text := 'https://mjhthzxdctpdpsgpkawe.supabase.co/storage/v1/object/public/site-media/';
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 6 then raise exception 'EMPTY'; end if;
  select data into d from docs where col = 'sales' and id = p_sale and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  w := case when jsonb_typeof(d->'work') = 'object' then d->'work' else '{}'::jsonb end;
  for it in select * from jsonb_array_elements(p_items) loop
    v_url := coalesce(it->>'url', '');
    if left(v_url, length(c_base)) <> c_base then raise exception 'BAD_URL'; end if;
    v_path := substr(v_url, length(c_base) + 1);
    if v_path !~ '^product/stock/\d{4}/[0-9a-f-]{36}\.(jpg|png|webp)$' then raise exception 'BAD_URL'; end if;
    insert into site_media(path, url, folder, alt_uz, alt_ru, width, height, in_gallery)
    values (v_path, v_url, 'gallery', left(coalesce(it->>'alt_uz', ''), 200), left(coalesce(it->>'alt_ru', ''), 200),
            nullif(it->>'w', '')::int, nullif(it->>'h', '')::int, true)
    on conflict (path) do update set in_gallery = true, alt_uz = excluded.alt_uz, alt_ru = excluded.alt_ru
    returning id into v_mid;
    v_media := v_media || to_jsonb(v_mid::text);
  end loop;
  -- shu ishning avval chiqarilgan rasmlari yangisi bilan almashadi (yozuv o'chirilmaydi, yashiriladi)
  update site_media set in_gallery = false
   where id::text in (select jsonb_array_elements_text(case when jsonb_typeof(w->'media') = 'array' then w->'media' else '[]'::jsonb end))
     and not (v_media ? id::text);
  w := w || jsonb_build_object('st', 'pub', 'media', v_media, 'pubBy', u->>'id', 'pubAt', clock_timestamp());
  update docs set data = d || jsonb_build_object('work', w), updated_at = clock_timestamp() where col = 'sales' and id = p_sale;
  return jsonb_build_object('ok', true, 'n', jsonb_array_length(v_media));
end $$;

-- admin: saytdan olish yoki "chiqarilmasin" deb belgilash
create or replace function public.work_unpublish(p_token text, p_sale text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; w jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  select data into d from docs where col = 'sales' and id = p_sale and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  w := case when jsonb_typeof(d->'work') = 'object' then d->'work' else '{}'::jsonb end;
  update site_media set in_gallery = false
   where id::text in (select jsonb_array_elements_text(case when jsonb_typeof(w->'media') = 'array' then w->'media' else '[]'::jsonb end));
  w := w || jsonb_build_object('st', 'off', 'offBy', u->>'id', 'offAt', clock_timestamp());
  update docs set data = d || jsonb_build_object('work', w), updated_at = clock_timestamp() where col = 'sales' and id = p_sale;
  return '{"ok":true}'::jsonb;
end $$;

revoke execute on function public._work_can(jsonb, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- murojaatlar
create or replace function public.lead_save(p_token text, p_id text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; o jsonb; n jsonb; v_phone text; v_st text; v_call text; v_src text; v_br text; v_log jsonb; v_note text; v_br_ok boolean;
begin
  u := _me(p_token);
  if u->>'role' not in ('admin', 'seller', 'operator') then raise exception 'ROLE'; end if;
  if coalesce(p_id, '') !~ '^[a-z0-9]{6,40}$' or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'COL'; end if;
  select data into o from docs where col = 'leads' and id = p_id and not deleted for update;
  -- berilmagan maydonlar eskicha qoladi
  n := coalesce(o, '{}'::jsonb) || p_data;
  v_phone := left(btrim(coalesce(n->>'phone', '')), 30);
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 9 then raise exception 'PHONE'; end if;
  v_st := coalesce(nullif(n->>'st', ''), 'open');
  if v_st not in ('open', 'won', 'lost') then raise exception 'COL'; end if;
  v_call := coalesce(n->>'callAt', '');
  if v_call <> '' and v_call !~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' then raise exception 'BAD_DATE'; end if;
  if v_st <> 'open' then v_call := ''; end if;
  v_src := coalesce(n->>'src', '');
  if v_src not in ('', 'google', 'yandex', 'telegram', 'instagram', 'sayt', 'tanish', 'yol', 'qayta', 'boshqa') then raise exception 'COL'; end if;
  v_br := coalesce(n->>'branch', '');
  if v_br <> '' then
    select exists(select 1 from site_settings s, jsonb_array_elements(coalesce(s.value->'branches', '[]'::jsonb)) b
                   where s.key = 'main' and b->>'id' = v_br) into v_br_ok;
    if not v_br_ok then raise exception 'BRANCH'; end if;
  end if;
  v_note := left(btrim(coalesce(p_data->>'logNote', '')), 300);
  v_log := case when jsonb_typeof(o->'log') = 'array' then o->'log' else '[]'::jsonb end;
  if o is null or v_note <> '' or coalesce(o->>'st', 'open') <> v_st or coalesce(o->>'callAt', '') <> v_call then
    v_log := v_log || jsonb_build_array(jsonb_build_object('at', clock_timestamp(), 'by', u->>'id', 'st', v_st, 'callAt', v_call, 'note', v_note));
  end if;
  v_log := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(v_log) with ordinality t(x, i)
             where i > jsonb_array_length(v_log) - 50);
  n := jsonb_build_object(
    'name', left(btrim(coalesce(n->>'name', '')), 100), 'phone', v_phone, 'ask', left(btrim(coalesce(n->>'ask', '')), 500),
    'src', v_src, 'branch', v_br, 'callAt', v_call, 'st', v_st, 'saleId', left(coalesce(n->>'saleId', ''), 60),
    'by', coalesce(o->>'by', u->>'id'), 'at', coalesce(o->'at', to_jsonb(clock_timestamp())),
    'upBy', u->>'id', 'upAt', clock_timestamp(), 'log', v_log);
  insert into docs(col, id, data) values ('leads', p_id, n)
  on conflict (col, id) do update set data = excluded.data, deleted = false, updated_at = clock_timestamp();
  return n || jsonb_build_object('id', p_id);
end $$;

create or replace function public.lead_del(p_token text, p_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  update docs set deleted = true, updated_at = clock_timestamp() where col = 'leads' and id = p_id;
  return '{"ok":true}'::jsonb;
end $$;

-- pull: kassa — admin/nazoratchi; murojaatlar — admin/nazoratchi/sotuvchi/operator (o'rnatuvchiga ketmaydi)
create or replace function public.pull(p_token text, p_since timestamp with time zone default null::timestamp with time zone)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; r jsonb; v_cash boolean; v_lead boolean;
begin
  u := _me(p_token);
  v_cash := u->>'role' in ('admin', 'supervisor');
  v_lead := u->>'role' in ('admin', 'supervisor', 'seller', 'operator');
  select coalesce(jsonb_agg(jsonb_build_object('col', col, 'id', id, 'data', data, 'deleted', deleted)), '[]'::jsonb) into r
    from docs
   where ((p_since is null and not deleted) or (p_since is not null and updated_at > p_since))
     and (col <> 'cash' or v_cash)
     and (col <> 'leads' or v_lead);
  return jsonb_build_object('now', clock_timestamp(), 'rows', r);
end $$;
