-- =====================================================================
-- Ichki dastur (ustaxona) v3: statistika va davomat
--   1) Harakatlar jurnali (act_log): kim, qachon, nima qildi — savdo, toʻlov,
--      dizayn, oʻrnatish, topshirish, arxiv, ombor, mahsulot.
--      docs jadvalidagi trigger avtomatik yozadi; jurnalda xato boʻlsa ham
--      asosiy amal (savdo, toʻlov...) toʻxtamaydi.
--   2) Davomat: xodim "Ishga keldim" / "Ketdim" bosadi (act_log, kind = in / out).
--   3) Roʻyxatlar (kim keldi-ketdi, harakatlar) FAQAT admin uchun.
-- =====================================================================

create table if not exists public.act_log(
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp(),
  uid text,
  kind text not null,
  ref text,
  info jsonb not null default '{}'::jsonb
);
create index if not exists act_log_at_idx on public.act_log(at);
create index if not exists act_log_uid_kind_at_idx on public.act_log(uid, kind, at);
alter table public.act_log enable row level security;
revoke all on public.act_log from anon, authenticated;

-- ---------- Joriy xodim: endi tranzaksiya ichida uning id si ham eslab qolinadi ----------
create or replace function public._me(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  select d.data || jsonb_build_object('id', d.id) into u
    from sessions s join docs d on d.col = 'users' and d.id = s.uid and not d.deleted
   where s.token = p_token and s.last_at > now() - interval '90 days';
  if u is null or coalesce((u->>'active')::boolean, true) = false then
    raise exception 'AUTH';
  end if;
  update sessions set last_at = now() where token = p_token and last_at < now() - interval '1 hour';
  perform set_config('app.uid', u->>'id', true);
  return u;
end $$;

-- ---------- Savdo va bekor qilish: ombordagi avtomatik oʻzgarish "ombor harakati" boʻlib yozilmasin ----------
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

create or replace function public.cancel_sale(p_token text, p_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; s jsonb; it jsonb;
begin
  u := _me(p_token);
  perform set_config('app.op', 'sale', true);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  select data into s from docs where col = 'sales' and id = p_id and not deleted for update;
  if s is null or s->>'status' = 'cancelled' then raise exception 'NOSALE'; end if;
  for it in select * from jsonb_array_elements(coalesce(s->'items', '[]'::jsonb)) loop
    update docs set data = jsonb_set(data, '{stock}', to_jsonb(coalesce((data->>'stock')::numeric, 0) + (it->>'qty')::numeric)),
                    updated_at = clock_timestamp()
     where col = 'products' and id = it->>'pid' and not deleted and coalesce(data->>'category', '') <> 'Xizmat';
  end loop;
  update docs set data = data || jsonb_build_object('status', 'cancelled',
           'cancelledAt', to_char(now() at time zone 'Asia/Tashkent', 'YYYY-MM-DD'), 'cancelledBy', u->>'id'),
         updated_at = clock_timestamp()
   where col = 'sales' and id = p_id;
  return '{"ok":true}'::jsonb;
end $$;

-- ---------- Trigger: savdo va mahsulot oʻzgarishlarini jurnalga yozish ----------
create or replace function public._act_docs() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_uid text := nullif(current_setting('app.uid', true), '');
        n jsonb := new.data; o jsonb; v_no text; v_name text; v_keys text[]; v_amt numeric;
        v_np int; v_op int; v_last bigint; v_d numeric;
begin
  begin
    if tg_op = 'UPDATE' then o := old.data; end if;

    if new.col = 'sales' then
      v_no := n->>'no';
      if o is null then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'sale', new.id, jsonb_build_object('no', v_no));
        return null;
      end if;
      if new.deleted and not old.deleted then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'sale_del', new.id, jsonb_build_object('no', v_no));
        return null;
      end if;
      if coalesce(n->>'status', '') = 'cancelled' and coalesce(o->>'status', '') <> 'cancelled' then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'cancel', new.id, jsonb_build_object('no', v_no));
      end if;
      v_np := case when jsonb_typeof(n->'payments') = 'array' then jsonb_array_length(n->'payments') else 0 end;
      v_op := case when jsonb_typeof(o->'payments') = 'array' then jsonb_array_length(o->'payments') else 0 end;
      if v_np > v_op then
        select coalesce(sum(case when jsonb_typeof(e->'amount') = 'number' then (e->>'amount')::numeric else 0 end), 0) into v_amt
          from jsonb_array_elements(n->'payments') with ordinality x(e, i) where i > v_op;
        insert into act_log(uid, kind, ref, info) values (v_uid, 'pay', new.id, jsonb_build_object('no', v_no, 'amount', v_amt));
      end if;
      if (n#>>'{design,status}') is distinct from (o#>>'{design,status}') then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'design', new.id, jsonb_build_object('no', v_no, 'st', n#>>'{design,status}'));
      end if;
      if (n#>>'{install,status}') is distinct from (o#>>'{install,status}') then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'install', new.id, jsonb_build_object('no', v_no, 'st', n#>>'{install,status}'));
      end if;
      if coalesce(n#>>'{install,installerId}', '') <> coalesce(o#>>'{install,installerId}', '') then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'assign', new.id, jsonb_build_object('no', v_no, 'to', n#>>'{install,installerId}'));
      end if;
      if jsonb_typeof(n->'handover') = 'object' and jsonb_typeof(o->'handover') is distinct from 'object' then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'handover', new.id, jsonb_build_object('no', v_no));
      end if;
      if coalesce(n->>'archived', 'false') <> coalesce(o->>'archived', 'false') then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'archive', new.id, jsonb_build_object('no', v_no, 'v', n->'archived'));
      end if;
      select array_agg(k order by k) into v_keys
        from (select jsonb_object_keys(n) k union select jsonb_object_keys(o)) x
       where k not in ('payments', 'design', 'install', 'handover', 'archived', 'status', 'cancelledAt', 'cancelledBy', 'no', 'sellerId', 'created', 'id')
         and (n->k) is distinct from (o->k);
      if v_keys is not null then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'edit', new.id, jsonb_build_object('no', v_no, 'keys', to_jsonb(v_keys)));
      end if;

    elsif new.col = 'products' then
      v_name := coalesce(n->>'name', '');
      if o is null or (old.deleted and not new.deleted) then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'prod_new', new.id, jsonb_build_object('name', v_name, 'stock', n->'stock'));
        return null;
      end if;
      if new.deleted and not old.deleted then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'prod_del', new.id, jsonb_build_object('name', v_name));
        return null;
      end if;
      -- savdo / bekor qilish paytidagi avtomatik kamayish-qaytish alohida yozilmaydi (savdoning oʻzi yoziladi)
      if current_setting('app.op', true) = 'sale' then return null; end if;
      if (n->'stock') is distinct from (o->'stock') then
        v_d := coalesce((n->>'stock')::numeric, 0) - coalesce((o->>'stock')::numeric, 0);
        -- ketma-ket +/− bosishlar (3 daqiqa ichida) bitta yozuvga birlashadi: d — jami oʻzgarish
        select id into v_last from act_log
         where kind = 'stock' and ref = new.id and uid is not distinct from v_uid and at > clock_timestamp() - interval '3 minutes'
         order by id desc limit 1;
        if v_last is null then
          insert into act_log(uid, kind, ref, info)
          values (v_uid, 'stock', new.id, jsonb_build_object('name', v_name, 'd', v_d, 'to', n->'stock'));
        else
          update act_log set info = info || jsonb_build_object('name', v_name, 'to', n->'stock', 'd', coalesce((info->>'d')::numeric, 0) + v_d),
                             at = clock_timestamp()
           where id = v_last;
          delete from act_log where id = v_last and (info->>'d')::numeric = 0;
        end if;
      end if;
      select array_agg(k order by k) into v_keys
        from (select jsonb_object_keys(n) k union select jsonb_object_keys(o)) x
       where k not in ('stock', 'id') and (n->k) is distinct from (o->k);
      if v_keys is not null then
        insert into act_log(uid, kind, ref, info) values (v_uid, 'prod_edit', new.id, jsonb_build_object('name', v_name, 'keys', to_jsonb(v_keys)));
      end if;
    end if;
  exception when others then
    null; -- jurnal yozilmasa ham asosiy amal davom etadi
  end;
  return null;
end $$;

drop trigger if exists docs_act on public.docs;
create trigger docs_act after insert or update on public.docs
  for each row when (new.col in ('sales', 'products')) execute function public._act_docs();

-- ---------- Davomat ----------
-- Toshkent vaqti boʻyicha bugungi kun boshi
create or replace function public._day0() returns timestamptz
language sql stable set search_path = public as $$
  select date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent'
$$;

-- Mening bugungi kelish-ketishlarim
create or replace function public.att_me(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; v_from timestamptz := _day0();
begin
  u := _me(p_token);
  return jsonb_build_object('day', to_char(now() at time zone 'Asia/Tashkent', 'YYYY-MM-DD'), 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'at', at, 'note', info->>'note') order by id)
      from act_log where uid = u->>'id' and kind in ('in', 'out') and at >= v_from), '[]'::jsonb));
end $$;

-- "Ishga keldim" (in) / "Ketdim" (out)
create or replace function public.att_mark(p_token text, p_kind text, p_note text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; v_last text; v_note text := left(trim(coalesce(p_note, '')), 200);
begin
  u := _me(p_token);
  if p_kind not in ('in', 'out') then raise exception 'COL'; end if;
  perform pg_advisory_xact_lock(hashtext('att:' || (u->>'id')));
  select kind into v_last from act_log
   where uid = u->>'id' and kind in ('in', 'out') and at >= _day0() order by id desc limit 1;
  if p_kind = 'in' and v_last = 'in' then raise exception 'ATT_IN'; end if;
  if p_kind = 'out' and v_last is distinct from 'in' then raise exception 'ATT_OUT'; end if;
  insert into act_log(uid, kind, info)
  values (u->>'id', p_kind, case when v_note <> '' then jsonb_build_object('note', v_note) else '{}'::jsonb end);
  return att_me(p_token);
end $$;

-- Admin: bugun kim keldi / ketdi (har 15 soniyada soʻraladi — yangi belgi kelsa xabar chiqadi)
create or replace function public.att_today(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  return jsonb_build_object('day', to_char(now() at time zone 'Asia/Tashkent', 'YYYY-MM-DD'), 'rows', coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'uid', uid, 'kind', kind, 'at', at, 'note', info->>'note') order by id)
      from act_log where kind in ('in', 'out') and at >= _day0()), '[]'::jsonb));
end $$;

-- Admin: davr boʻyicha jurnal (p_att = true boʻlsa faqat kelish-ketish)
create or replace function public.act_list(p_token text, p_from timestamptz, p_to timestamptz, p_att boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  if p_from is null or p_to is null or p_to <= p_from or p_to - p_from > interval '400 days' then raise exception 'COL'; end if;
  return jsonb_build_object('rows', coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'uid', uid, 'kind', kind, 'ref', ref, 'at', at, 'info', info) order by id)
      from (select * from act_log
             where at >= p_from and at < p_to and (not coalesce(p_att, false) or kind in ('in', 'out'))
             order by id desc limit 5000) x), '[]'::jsonb));
end $$;

grant execute on function public.att_me(text), public.att_mark(text, text, text), public.att_today(text),
  public.act_list(text, timestamptz, timestamptz, boolean) to anon, authenticated;
revoke execute on function public._act_docs() from public, anon, authenticated;
