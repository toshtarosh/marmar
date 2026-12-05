-- =====================================================================
-- Ichki dastur (ustaxona) v2:
--   1) "Topshirildi" va arxiv: savdoga handover / archived maydonlari
--   2) Yangi rol: supervisor — "Nazoratchi (boshliq)": hammasini ko'radi,
--      faqat ombor (mahsulot soni va kartochkasi) bilan ishlay oladi
--   3) Xodimlar umumiy chati: matn, ovozli xabar (ratsiya), fayl/rasm;
--      xabarlar 24 soatdan keyin o'chadi
-- =====================================================================

-- ---------- 1. Savdoni yangilash: o'rnatish / dizayn / topshirish / arxiv ----------
create or replace function public.patch_doc(p_token text, p_col text, p_id text, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; r text;
begin
  u := _me(p_token);
  r := u->>'role';
  if p_col <> 'sales' or jsonb_typeof(p_patch) <> 'object' then raise exception 'COL'; end if;
  if exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('install', 'design', 'handover', 'archived')) then raise exception 'ROLE'; end if;
  if r = 'supervisor' then raise exception 'ROLE'; end if;
  if r = 'installer' and exists(select 1 from jsonb_object_keys(p_patch) k where k <> 'install') then raise exception 'ROLE'; end if;
  if r = 'operator' and exists(select 1 from jsonb_object_keys(p_patch) k where k <> 'design') then raise exception 'ROLE'; end if;
  update docs d set data = d.data || (
           select coalesce(jsonb_object_agg(e.k,
                    case when jsonb_typeof(d.data->e.k) = 'object' and jsonb_typeof(e.v) = 'object'
                         then (d.data->e.k) || e.v else e.v end), '{}'::jsonb)
             from jsonb_each(p_patch) as e(k, v)),
         updated_at = clock_timestamp()
   where d.col = 'sales' and d.id = p_id and not d.deleted;
  if not found then raise exception 'NOSALE'; end if;
  return '{"ok":true}'::jsonb;
end $$;

-- ---------- 2. Nazoratchi: ombor ishlari ----------
create or replace function public.adjust_stock(p_token text, p_id text, p_delta numeric) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' not in ('admin', 'supervisor') then raise exception 'ROLE'; end if;
  update docs set data = jsonb_set(data, '{stock}', to_jsonb(greatest(0, coalesce((data->>'stock')::numeric, 0) + p_delta))),
                  updated_at = clock_timestamp()
   where col = 'products' and id = p_id and not deleted;
  return '{"ok":true}'::jsonb;
end $$;

create or replace function public.put_doc(p_token text, p_col text, p_id text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if not (u->>'role' = 'admin' or (u->>'role' = 'supervisor' and p_col = 'products')) then raise exception 'ROLE'; end if;
  if p_col not in ('products', 'meta', 'sales') or coalesce(p_id, '') = '' or jsonb_typeof(p_data) <> 'object' then raise exception 'COL'; end if;
  insert into docs(col, id, data) values (p_col, p_id, p_data - 'id')
  on conflict (col, id) do update set data = excluded.data, deleted = false, updated_at = clock_timestamp();
  return '{"ok":true}'::jsonb;
end $$;

create or replace function public.save_user(p_token text, p_id text, p_data jsonb, p_pw text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u jsonb; v_id text := nullif(p_id, ''); v_login text := lower(trim(coalesce(p_data->>'login', '')));
        v_role text := coalesce(p_data->>'role', 'seller'); v_active boolean := coalesce((p_data->>'active')::boolean, true);
        v_name text := trim(coalesce(p_data->>'name', '')); old jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  if v_name = '' then raise exception 'NOUSER'; end if;
  if v_login !~ '^[a-z0-9_.]{3,}$' then raise exception 'BAD_LOGIN'; end if;
  if v_role not in ('admin', 'seller', 'operator', 'installer', 'supervisor') then raise exception 'ROLE'; end if;
  if exists(select 1 from accounts where login = v_login and id is distinct from v_id) then raise exception 'LOGIN_TAKEN'; end if;
  if v_id is null then
    if length(coalesce(p_pw, '')) < 4 then raise exception 'SHORT'; end if;
    v_id := gen_random_uuid()::text;
    insert into accounts(id, login, pw) values (v_id, v_login, crypt(p_pw, gen_salt('bf')));
    insert into docs(col, id, data) values ('users', v_id, jsonb_build_object(
      'name', v_name, 'phone', coalesce(p_data->>'phone', ''), 'role', v_role, 'login', v_login,
      'active', v_active, 'created', (extract(epoch from now()) * 1000)::bigint));
  else
    select data into old from docs where col = 'users' and id = v_id and not deleted;
    if old is null then raise exception 'NOUSER'; end if;
    if old->>'role' = 'admin' and (v_role <> 'admin' or not v_active) and not exists(
         select 1 from docs where col = 'users' and id <> v_id and not deleted
            and data->>'role' = 'admin' and coalesce((data->>'active')::boolean, true)) then
      raise exception 'LAST_ADMIN';
    end if;
    update accounts set login = v_login where id = v_id;
    if length(coalesce(p_pw, '')) > 0 then
      if length(p_pw) < 4 then raise exception 'SHORT'; end if;
      update accounts set pw = crypt(p_pw, gen_salt('bf')) where id = v_id;
      delete from sessions where uid = v_id and token <> p_token;
    end if;
    update docs set data = data || jsonb_build_object('name', v_name, 'phone', coalesce(p_data->>'phone', ''),
             'role', v_role, 'login', v_login, 'active', v_active),
           updated_at = clock_timestamp()
     where col = 'users' and id = v_id;
    if not v_active then delete from sessions where uid = v_id; end if;
  end if;
  return jsonb_build_object('id', v_id);
end $$;

-- Nazoratchi saytdan kelgan buyurtmalarni ko'radi (o'zgartira olmaydi)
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
      'created_at', o.created_at, 'note', o.admin_note) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

-- ---------- 3. Umumiy chat ----------
create table if not exists public.chat_messages(
  id bigint generated always as identity primary key,
  uid text not null,
  kind text not null check (kind in ('text', 'voice', 'image', 'file')),
  body text not null default '',
  file_name text,
  mime text,
  size int,
  dur numeric,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_created_idx on public.chat_messages(created_at);

create table if not exists public.chat_blobs(
  id bigint primary key references public.chat_messages(id) on delete cascade,
  data text not null
);

alter table public.chat_messages enable row level security;
alter table public.chat_blobs enable row level security;
revoke all on public.chat_messages, public.chat_blobs from anon, authenticated;

create or replace function public._chat_cleanup() returns void
language sql security definer set search_path = public as $$
  delete from chat_messages where created_at < now() - interval '24 hours';
$$;
revoke execute on function public._chat_cleanup() from public, anon, authenticated;

create or replace function public.chat_send(p_token text, p_kind text, p_body text default '', p_file_name text default null,
                                            p_mime text default null, p_data text default null, p_dur numeric default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; v_id bigint; v_size int;
begin
  u := _me(p_token);
  if p_kind not in ('text', 'voice', 'image', 'file') then raise exception 'COL'; end if;
  if p_kind = 'text' and length(trim(coalesce(p_body, ''))) = 0 then raise exception 'EMPTY'; end if;
  if length(coalesce(p_body, '')) > 4000 then raise exception 'TOO_BIG'; end if;
  if p_kind <> 'text' and coalesce(p_data, '') = '' then raise exception 'EMPTY'; end if;
  if length(coalesce(p_data, '')) > 7200000 then raise exception 'TOO_BIG'; end if;   -- ~5 MB fayl
  v_size := (length(coalesce(p_data, '')) * 3 / 4)::int;
  perform _chat_cleanup();
  insert into chat_messages(uid, kind, body, file_name, mime, size, dur)
  values (u->>'id', p_kind, coalesce(p_body, ''), left(p_file_name, 200), left(p_mime, 100),
          case when p_kind = 'text' then null else v_size end, p_dur)
  returning id into v_id;
  if p_kind <> 'text' then insert into chat_blobs(id, data) values (v_id, p_data); end if;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.chat_pull(p_token text, p_after bigint default 0) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; r jsonb;
begin
  u := _me(p_token);
  perform _chat_cleanup();
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'uid', uid, 'kind', kind, 'body', body, 'file_name', file_name,
           'mime', mime, 'size', size, 'dur', dur, 'at', created_at) order by id), '[]'::jsonb)
    into r
    from (select * from chat_messages where id > coalesce(p_after, 0) order by id limit 300) m;
  return jsonb_build_object('rows', r, 'oldest', (select min(id) from chat_messages), 'now', now());
end $$;

create or replace function public.chat_blob(p_token text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; r jsonb;
begin
  u := _me(p_token);
  select jsonb_build_object('data', b.data, 'mime', m.mime, 'file_name', m.file_name) into r
    from chat_blobs b join chat_messages m on m.id = b.id where b.id = p_id;
  if r is null then raise exception 'GONE'; end if;
  return r;
end $$;

create or replace function public.chat_delete(p_token text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  delete from chat_messages where id = p_id and (uid = u->>'id' or u->>'role' = 'admin');
  return '{"ok":true}'::jsonb;
end $$;

grant execute on function
  public.patch_doc(text, text, text, jsonb), public.adjust_stock(text, text, numeric),
  public.put_doc(text, text, text, jsonb), public.save_user(text, text, jsonb, text),
  public.site_internal_orders(text, int),
  public.chat_send(text, text, text, text, text, text, numeric), public.chat_pull(text, bigint),
  public.chat_blob(text, bigint), public.chat_delete(text, bigint)
to anon, authenticated;

notify pgrst, 'reload schema';
