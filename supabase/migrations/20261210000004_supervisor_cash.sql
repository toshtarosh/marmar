-- Nazoratchi (boshliq, dadam) — faqat kuzatuvchi va kassachi:
--  * hech qanday savdo/dizayn/o'rnatish/mahsulot/sayt/chat amalini bajara olmaydi;
--  * "cash" (kassa) yozuvlarini qo'sha oladi: sotuvchidan pul qabul qilish, omborga xarid, oylik berish;
--  * kassa va oyliklar faqat admin va nazoratchiga ko'rinadi (pull filtri);
--  * davomat va statistikani ko'ra oladi (act_list).
-- Oylik stavkalari ("cash/cfg") faqat admin tomonidan o'zgartiriladi.

create or replace function public.put_doc(p_token text, p_col text, p_id text, p_data jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb; r text;
begin
  u := _me(p_token);
  r := u->>'role';
  if p_col not in ('products', 'meta', 'sales', 'cash') or coalesce(p_id, '') = '' or jsonb_typeof(p_data) <> 'object' then raise exception 'COL'; end if;
  if p_col = 'cash' then
    if r not in ('admin', 'supervisor') then raise exception 'ROLE'; end if;
    if p_id = 'cfg' then
      if r <> 'admin' then raise exception 'ROLE'; end if;
    else
      if p_id !~ '^[a-z0-9]{6,40}$' then raise exception 'COL'; end if;
      if coalesce(p_data->>'kind', '') not in ('in', 'buy', 'salary', 'other') then raise exception 'COL'; end if;
      if coalesce(p_data->>'amount', '') !~ '^\d{1,12}(\.\d{1,2})?$' or (p_data->>'amount')::numeric <= 0 then raise exception 'AMOUNT'; end if;
      -- mavjud yozuvni faqat admin o'zgartiradi; nazoratchi faqat yangi qo'shadi
      if exists(select 1 from docs where col = 'cash' and id = p_id and not deleted) then
        if r <> 'admin' then raise exception 'ROLE'; end if;
      else
        p_data := p_data || jsonb_build_object('by', u->>'id', 'at', clock_timestamp());
      end if;
    end if;
  elsif r <> 'admin' then
    raise exception 'ROLE';
  end if;
  insert into docs(col, id, data) values (p_col, p_id, p_data - 'id')
  on conflict (col, id) do update set data = excluded.data, deleted = false, updated_at = clock_timestamp();
  return '{"ok":true}'::jsonb;
end $function$;

create or replace function public.del_doc(p_token text, p_col text, p_id text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb; r text;
begin
  u := _me(p_token);
  r := u->>'role';
  if p_col not in ('products', 'meta', 'sales', 'cash') then raise exception 'COL'; end if;
  if p_col = 'cash' then
    if p_id = 'cfg' then raise exception 'COL'; end if;
    -- admin istalgan yozuvni, nazoratchi faqat o'zi kiritganini o'chiradi
    if not (r = 'admin' or (r = 'supervisor' and exists(
        select 1 from docs where col = 'cash' and id = p_id and data->>'by' = u->>'id'))) then
      raise exception 'ROLE';
    end if;
  elsif r <> 'admin' then
    raise exception 'ROLE';
  end if;
  update docs set deleted = true, updated_at = clock_timestamp() where col = p_col and id = p_id;
  return '{"ok":true}'::jsonb;
end $function$;

-- kassa yozuvlari faqat admin va nazoratchiga yuboriladi
create or replace function public.pull(p_token text, p_since timestamp with time zone default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb; r jsonb; v_cash boolean;
begin
  u := _me(p_token);
  v_cash := u->>'role' in ('admin', 'supervisor');
  select coalesce(jsonb_agg(jsonb_build_object('col', col, 'id', id, 'data', data, 'deleted', deleted)), '[]'::jsonb) into r
    from docs
   where ((p_since is null and not deleted) or (p_since is not null and updated_at > p_since))
     and (col <> 'cash' or v_cash);
  return jsonb_build_object('now', clock_timestamp(), 'rows', r);
end $function$;

-- davomat va faoliyat: admin va nazoratchi ko'radi
create or replace function public.act_list(p_token text, p_from timestamp with time zone, p_to timestamp with time zone, p_att boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' not in ('admin', 'supervisor') then raise exception 'ROLE'; end if;
  if p_from is null or p_to is null or p_to <= p_from or p_to - p_from > interval '400 days' then raise exception 'COL'; end if;
  return jsonb_build_object('rows', coalesce((
    select jsonb_agg(jsonb_build_object('id', id, 'uid', uid, 'kind', kind, 'ref', ref, 'at', at, 'info', info) order by id)
      from (select * from act_log
             where at >= p_from and at < p_to and (not coalesce(p_att, false) or kind in ('in', 'out'))
             order by id desc limit 5000) x), '[]'::jsonb));
end $function$;

-- nazoratchi chatga yozmaydi va xabar o'chirmaydi (faqat o'qiydi)
do $$
declare d text;
begin
  select pg_get_functiondef('public.chat_send(text,text,text,text,text,text,numeric)'::regprocedure) into d;
  if position('SUPERVISOR_RO' in d) = 0 then
    d := replace(d, $x$  u := _me(p_token);
  if p_kind not in$x$, $x$  u := _me(p_token);
  if u->>'role' = 'supervisor' then raise exception 'ROLE'; end if; -- SUPERVISOR_RO
  if p_kind not in$x$);
    if position('SUPERVISOR_RO' in d) = 0 then raise exception 'chat_send patch failed'; end if;
    execute d;
  end if;
end $$;

create or replace function public.chat_delete(p_token text, p_id bigint)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb;
begin
  u := _me(p_token);
  if u->>'role' = 'supervisor' then raise exception 'ROLE'; end if;
  delete from chat_messages where id = p_id and (uid = u->>'id' or u->>'role' = 'admin');
  return '{"ok":true}'::jsonb;
end $function$;

-- bugun kim ishda: nazoratchi ham ko'radi
do $$
declare d text;
begin
  select pg_get_functiondef('public.att_today(text)'::regprocedure) into d;
  if position($x$not in ('admin', 'supervisor')$x$ in d) = 0 then
    d := replace(d, $x$if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;$x$, $x$if u->>'role' not in ('admin', 'supervisor') then raise exception 'ROLE'; end if;$x$);
    if position($x$not in ('admin', 'supervisor')$x$ in d) = 0 then raise exception 'att_today patch failed'; end if;
    execute d;
  end if;
end $$;
