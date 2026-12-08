-- =====================================================================
-- Ikki filial va bir nechta vazifa
--   * Filiallar ro'yxati site_settings.value.branches da (admin panel → Sozlamalar → Filiallar)
--   * Saytdan kelgan arizada mijoz tanlagan filial (site_orders.branch)
--   * Xodimda filial (data.branch) va qo'shimcha vazifalar (data.roles), masalan
--     sotuvchi + operator. Telefon/qurilma sessiyasida tanlangan vazifa (sessions.role)
--     _me() orqali barcha tekshiruvlarga o'tadi — bitta login bilan ishlash.
--   * Saytdan yangi ariza haqidagi bildirishnoma: admin + shu filial sotuvchilari
-- Ombor umumiy (bitta) — o'zgarmaydi.
-- =====================================================================

alter table public.site_orders add column if not exists branch text;
alter table public.sessions add column if not exists role text;

-- ---------- joriy xodim: sessiyada tanlangan qo'shimcha vazifa ----------
create or replace function public._me(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; r text;
begin
  select d.data || jsonb_build_object('id', d.id), s.role into u, r
    from sessions s join docs d on d.col = 'users' and d.id = s.uid and not d.deleted
   where s.token = p_token and s.last_at > now() - interval '90 days';
  if u is null or coalesce((u->>'active')::boolean, true) = false then
    raise exception 'AUTH';
  end if;
  if r is not null and r <> coalesce(u->>'role', '') and r <> 'admin'
     and jsonb_typeof(u->'roles') = 'array' and (u->'roles') ? r then
    u := u || jsonb_build_object('role', r, 'base_role', u->>'role');
  end if;
  update sessions set last_at = now() where token = p_token and last_at < now() - interval '1 hour';
  perform set_config('app.uid', u->>'id', true);
  return u;
end $$;

-- ---------- vazifani almashtirish (shu qurilma uchun) ----------
create or replace function public.set_role(p_token text, p_role text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; b jsonb;
begin
  u := _me(p_token);
  select data into b from docs where col = 'users' and id = u->>'id' and not deleted;
  if coalesce(p_role, '') = '' or p_role = b->>'role' then
    update sessions set role = null where token = p_token;
    return jsonb_build_object('role', b->>'role');
  end if;
  if p_role = 'admin' or not (jsonb_typeof(b->'roles') = 'array' and (b->'roles') ? p_role) then raise exception 'ROLE'; end if;
  update sessions set role = p_role where token = p_token;
  return jsonb_build_object('role', p_role);
end $$;
grant execute on function public.set_role(text, text) to anon, authenticated;

-- ---------- xodimni saqlash: + qo'shimcha vazifalar va filial ----------
create or replace function public.save_user(p_token text, p_id text, p_data jsonb, p_pw text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u jsonb; v_id text := nullif(p_id, ''); v_login text := lower(trim(coalesce(p_data->>'login', '')));
        v_role text := coalesce(p_data->>'role', 'seller'); v_active boolean := coalesce((p_data->>'active')::boolean, true);
        v_name text := trim(coalesce(p_data->>'name', '')); old jsonb; v_roles jsonb; v_branch text;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  if v_name = '' then raise exception 'NOUSER'; end if;
  if v_login !~ '^[a-z0-9_.]{3,}$' then raise exception 'BAD_LOGIN'; end if;
  if v_role not in ('admin', 'seller', 'operator', 'installer', 'supervisor') then raise exception 'ROLE'; end if;
  if exists(select 1 from accounts where login = v_login and id is distinct from v_id) then raise exception 'LOGIN_TAKEN'; end if;
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into v_roles
    from jsonb_array_elements_text(case when jsonb_typeof(p_data->'roles') = 'array' then p_data->'roles' else '[]'::jsonb end) x
   where x in ('seller', 'operator', 'installer', 'supervisor') and x <> v_role and v_role <> 'admin';
  v_branch := case when coalesce(p_data->>'branch', '') ~ '^[a-z0-9_-]{1,40}$' then p_data->>'branch' else '' end;
  if v_id is null then
    if length(coalesce(p_pw, '')) < 4 then raise exception 'SHORT'; end if;
    v_id := gen_random_uuid()::text;
    insert into accounts(id, login, pw) values (v_id, v_login, crypt(p_pw, gen_salt('bf')));
    insert into docs(col, id, data) values ('users', v_id, jsonb_build_object(
      'name', v_name, 'phone', coalesce(p_data->>'phone', ''), 'role', v_role, 'login', v_login,
      'roles', v_roles, 'branch', v_branch,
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
             'role', v_role, 'login', v_login, 'active', v_active, 'roles', v_roles, 'branch', v_branch),
           updated_at = clock_timestamp()
     where col = 'users' and id = v_id;
    -- olib tashlangan vazifada qolgan qurilmalar asosiy vazifaga qaytadi
    update sessions set role = null where uid = v_id and role is not null and not (v_roles ? role);
    if not v_active then delete from sessions where uid = v_id; end if;
  end if;
  return jsonb_build_object('id', v_id);
end $$;

-- ---------- bildirishnoma oluvchilar: qo'shimcha vazifalar ham hisobga olinadi ----------
create or replace function public._push_uids(p_roles text[], p_except text default null) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from docs
   where col = 'users' and not deleted and coalesce((data->>'active')::boolean, true)
     and (data->>'role' = any(p_roles)
          or exists(select 1 from jsonb_array_elements_text(case when jsonb_typeof(data->'roles') = 'array' then data->'roles' else '[]'::jsonb end) r
                     where r = any(p_roles)))
     and id is distinct from p_except
$$;

-- saytdan ariza: admin + tanlangan filial sotuvchilari (filial tanlanmagan yoki sotuvchisi yo'q bo'lsa — hamma sotuvchi)
create or replace function public._push_site_uids(p_branch text) returns text[]
language sql stable security definer set search_path = public as $$
  with sellers as (
    select id, coalesce(data->>'branch', '') as br, data->>'role' as role from docs
     where col = 'users' and not deleted and coalesce((data->>'active')::boolean, true)
       and (data->>'role' in ('admin', 'seller')
            or (jsonb_typeof(data->'roles') = 'array' and (data->'roles') ? 'seller'))
  )
  select coalesce(array_agg(id), '{}') from sellers
   where role = 'admin' or coalesce(p_branch, '') = '' or br in ('', p_branch)
      or not exists(select 1 from sellers x where x.role <> 'admin' and x.br = p_branch)
$$;

create or replace function public._branch_name(p_id text) returns text
language sql stable security definer set search_path = public as $$
  select b->>'name_uz' from site_settings s, jsonb_array_elements(case when jsonb_typeof(s.value->'branches') = 'array' then s.value->'branches' else '[]'::jsonb end) b
   where s.key = 'main' and b->>'id' = p_id limit 1
$$;

-- ---------- ariza qabul qilish: + filial ----------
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
  v_branch text := case when coalesce(p->>'branch','') ~ '^[a-z0-9_-]{1,40}$' then p->>'branch' end;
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

  insert into public.site_orders(client_token,customer_id,name,phone,country,product_id,product_name,comment,attachments,source,lang,visitor_id,session_id,design,kind,sill,branch)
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
    v_sill,
    v_branch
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

-- ---------- ichki dastur: arizalar (+ filial) ----------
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
      'kind', o.kind, 'sill', o.sill, 'branch', o.branch) order by o.created_at desc), '[]'::jsonb)
  into r
  from (select * from public.site_orders order by created_at desc limit least(greatest(p_limit,1),500)) o;
  return jsonb_build_object('orders', r, 'new', (select count(*) from public.site_orders where status = 'new'));
end $$;

-- ---------- bildirishnomalar: saytdan ariza → shu filial sotuvchilariga ----------
CREATE OR REPLACE FUNCTION public._push_claim(p_q bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare q push_queue; a act_log; s jsonb; m chat_messages; o site_orders;
        v jsonb := '[]'::jsonb; v_no text; v_who text; v_tot numeric; v_paid numeric; v_url text; v_inst text;
begin
  update push_queue set done_at = now()
   where id = p_q and done_at is null and created_at > now() - interval '30 minutes'
  returning * into q;
  if q.id is null then return jsonb_build_object('msgs', v); end if;
  begin
    if q.src = 'act' then
      select * into a from act_log where id = q.ref::bigint;
      if a.id is null then return jsonb_build_object('msgs', v); end if;
      v_who := _uname(a.uid);
      if a.kind in ('in', 'out') then
        -- kelish-ketish: faqat admin
        v := _push_to(_push_uids(array['admin'], a.uid),
               v_who || case when a.kind = 'in' then ' ishga keldi' else ' ishdan ketdi' end,
               to_char(a.at at time zone 'Asia/Tashkent', 'HH24:MI') || coalesce(' · “' || nullif(a.info->>'note', '') || '”', ''),
               'att-' || a.id, '?go=home');
      else
        select data into s from docs where col = 'sales' and id = a.ref and not deleted;
        if s is null then return jsonb_build_object('msgs', v); end if;
        v_no := coalesce(s->>'no', '');
        v_url := '?go=sale:' || a.ref;
        select coalesce(sum(coalesce((i->>'price')::numeric, 0) * coalesce((i->>'qty')::numeric, 0)), 0) into v_tot
          from jsonb_array_elements(case when jsonb_typeof(s->'items') = 'array' then s->'items' else '[]'::jsonb end) i;
        v_tot := greatest(0, v_tot + case when s#>>'{install,needed}' = 'true' then coalesce((s#>>'{install,price}')::numeric, 0) else 0 end
                                   - coalesce((s->>'discount')::numeric, 0));
        if a.kind = 'sale' then
          v := v || _push_to(_push_uids(array['admin'], a.uid), 'Yangi savdo №' || v_no,
                 v_who || ' · ' || coalesce(s#>>'{customer,name}', '') || ' · ' || _som(v_tot)
                 || coalesce(' · ' || nullif(_branch_name(s->>'branch'), ''), ''), 'sale-' || a.ref, v_url);
          if s#>>'{design,needed}' = 'true' or (s->'design' is null and length(trim(coalesce(s->>'engraving', ''))) > 0) then
            v := v || _push_to(_push_uids(array['operator'], a.uid), 'Yangi dizayn ishi №' || v_no,
                   'Marhum: ' || coalesce(nullif(s#>>'{deceased,name}', ''), '—') || coalesce(' · tayyor: ' || _dm(s->>'ready'), ''),
                   'dz-' || a.ref, v_url);
          end if;
        end if;
        v_inst := case when a.kind = 'assign' then nullif(a.info->>'to', '')
                       when a.kind = 'sale' and s#>>'{install,needed}' = 'true' then nullif(s#>>'{install,installerId}', '') end;
        if v_inst is not null then
          v := v || _push_to(array_remove(array[v_inst], a.uid), 'Sizga yangi oʻrnatish №' || v_no,
                 coalesce(nullif(s->>'cemetery', ''), 'Qabriston koʻrsatilmagan') || coalesce(' · ' || _dm(s#>>'{install,date}'), ''),
                 'ins-' || a.ref, v_url);
        end if;
        if a.kind = 'design' then
          v := _push_to(array_remove(array[s->>'sellerId'], a.uid), 'Dizayn tayyor №' || v_no,
                 'Marhum: ' || coalesce(nullif(s#>>'{deceased,name}', ''), '—') || ' · operator: ' || v_who, 'dzok-' || a.ref, v_url);
        elsif a.kind = 'install' then
          select coalesce(sum(coalesce((p->>'amount')::numeric, 0)), 0) into v_paid
            from jsonb_array_elements(case when jsonb_typeof(s->'payments') = 'array' then s->'payments' else '[]'::jsonb end) p;
          v := _push_to(array_remove(array[s->>'sellerId'], a.uid), 'Yodgorlik oʻrnatildi №' || v_no,
                 coalesce(s#>>'{customer,name}', '') || case when v_tot - v_paid > 0 then ' · qoldiq toʻlov: ' || _som(v_tot - v_paid)
                                                             else ' · toʻliq toʻlangan' end,
                 'insok-' || a.ref, v_url);
        end if;
      end if;

    elsif q.src = 'chat' then
      select * into m from chat_messages where id = q.ref::bigint;
      if m.id is null then return jsonb_build_object('msgs', v); end if;
      v := _push_to(array(select id from docs where col = 'users' and not deleted and id <> m.uid), _uname(m.uid),
             case m.kind when 'text' then left(m.body, 160)
                         when 'voice' then 'Ovozli xabar' || coalesce(' (' || round(m.dur)::int || ' soniya)', '')
                         when 'image' then 'Rasm'
                         else 'Fayl: ' || coalesce(m.file_name, '') end,
             '', '?go=chat', true);

    elsif q.src = 'site' then
      select * into o from site_orders where id = q.ref::uuid;
      if o.id is null then return jsonb_build_object('msgs', v); end if;
      v := _push_to(_push_site_uids(o.branch), 'Saytdan yangi ariza' || coalesce(' №' || o.no, ''),
             coalesce(o.name, '') || ' · ' || coalesce(o.phone, '') || coalesce(' · ' || nullif(o.product_name, ''), '')
             || coalesce(' · ' || nullif(_branch_name(o.branch), ''), ''),
             'site-' || o.id, '?go=site');

    elsif q.src = 'test' then
      v := _push_to(array[q.ref], 'MARMAR', 'Bildirishnomalar ishlayapti ✓', 'test', '?go=home');
    end if;
  exception when others then
    return jsonb_build_object('msgs', '[]'::jsonb, 'err', sqlerrm);
  end;
  return jsonb_build_object('msgs', v);
end $function$;

revoke execute on function public._push_site_uids(text), public._branch_name(text) from public, anon, authenticated;
