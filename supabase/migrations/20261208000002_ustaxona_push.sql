-- =====================================================================
-- Ichki dastur: telefon bildirishnomalari (Web Push), mobil ilova kabi.
--   * Har bir qurilma obunasi push_subs jadvalida (faqat server oʻqiydi).
--   * Hodisa boʻlganda (kelish-ketish, savdo, usta biriktirish, dizayn tayyor,
--     oʻrnatildi, chat, saytdan ariza) trigger push_queue ga yozadi va
--     pg_net orqali "push-send" edge funksiyasini chaqiradi.
--   * Funksiya navbatni _push_claim bilan oladi (faqat service_role),
--     xabarni shifrlab Apple / Google push serverlariga yuboradi.
--   * VAPID kalitlari funksiyaning oʻzida yaratiladi va push_keys da turadi:
--     maxfiy kalit hech qachon brauzerga chiqmaydi.
-- =====================================================================
create extension if not exists pg_net;

create table if not exists public.push_keys(
  id smallint primary key default 1 check (id = 1),
  pub text not null,
  jwk jsonb not null,
  created_at timestamptz not null default now()
);
create table if not exists public.push_subs(
  endpoint text primary key,
  uid text not null,
  sub jsonb not null,
  prefs jsonb not null default '{}'::jsonb,
  ua text,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  ok_at timestamptz,
  fails int not null default 0,
  last_status int,
  last_err text
);
create index if not exists push_subs_uid_idx on public.push_subs(uid);
create table if not exists public.push_queue(
  id bigint generated always as identity primary key,
  src text not null,
  ref text not null,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists push_queue_created_idx on public.push_queue(created_at);
alter table public.push_keys enable row level security;
alter table public.push_subs enable row level security;
alter table public.push_queue enable row level security;
revoke all on public.push_keys, public.push_subs, public.push_queue from anon, authenticated;

-- ---------- yordamchilar ----------
create or replace function public._uname(p_id text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select data->>'name' from docs where col = 'users' and id = p_id), 'Xodim')
$$;
create or replace function public._som(n numeric) returns text
language sql immutable as $$
  select replace(to_char(round(coalesce(n, 0)), 'FM999,999,999,999,990'), ',', ' ') || ' soʻm'
$$;
create or replace function public._dm(p text) returns text
language sql immutable as $$
  select case when p ~ '^\d{4}-\d{2}-\d{2}' then substr(p, 9, 2) || '.' || substr(p, 6, 2) end
$$;
-- faol xodimlar (roli boʻyicha), bittasidan tashqari
create or replace function public._push_uids(p_roles text[], p_except text default null) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id), '{}') from docs
   where col = 'users' and not deleted and coalesce((data->>'active')::boolean, true)
     and data->>'role' = any(p_roles) and id is distinct from p_except
$$;
-- tanlangan xodimlarning barcha qurilmalari uchun xabar roʻyxati
create or replace function public._push_to(p_uids text[], p_title text, p_body text, p_tag text, p_url text, p_chat boolean default false) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'sub', s.sub, 'title', p_title,
           'body', coalesce(p_body, ''), 'tag', coalesce(p_tag, ''), 'url', coalesce(p_url, ''))), '[]'::jsonb)
    from push_subs s
    join docs d on d.col = 'users' and d.id = s.uid and not d.deleted and coalesce((d.data->>'active')::boolean, true)
   where s.uid = any(p_uids) and (not p_chat or coalesce((s.prefs->>'chat')::boolean, true))
$$;

-- ---------- navbatga qoʻyish va funksiyani chaqirish ----------
create or replace function public._push_enqueue(p_src text, p_ref text) returns void
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not exists (select 1 from push_subs) then return; end if;
  insert into push_queue(src, ref) values (p_src, p_ref) returning id into v_id;
  perform net.http_post(
    url := 'https://mjhthzxdctpdpsgpkawe.supabase.co/functions/v1/push-send',
    body := jsonb_build_object('q', v_id),
    headers := jsonb_build_object('Content-Type', 'application/json',
                 'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qaHRoenhkY3RwZHBzZ3BrYXdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MjY4NDksImV4cCI6MjExMTIwMjg0OX0.zuY9RbtedvncYzkMifvys-rxNH0USJVz5w2txlaij5Q'),
    timeout_milliseconds := 20000);
  delete from push_queue where created_at < now() - interval '3 days';
exception when others then
  null; -- bildirishnoma yuborilmasa ham asosiy amal davom etadi
end $$;

create or replace function public._push_on_act() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind in ('in', 'out', 'sale', 'assign') or (new.kind in ('design', 'install') and new.info->>'st' = 'done') then
    perform _push_enqueue('act', new.id::text);
  end if;
  return null;
end $$;
drop trigger if exists act_log_push on public.act_log;
create trigger act_log_push after insert on public.act_log for each row execute function public._push_on_act();

create or replace function public._push_on_chat() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform _push_enqueue('chat', new.id::text);
  return null;
end $$;
drop trigger if exists chat_push on public.chat_messages;
create trigger chat_push after insert on public.chat_messages for each row execute function public._push_on_chat();

create or replace function public._push_on_site() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform _push_enqueue('site', new.id::text);
  return null;
end $$;
drop trigger if exists site_orders_push on public.site_orders;
create trigger site_orders_push after insert on public.site_orders for each row execute function public._push_on_site();

-- ---------- funksiya uchun: navbatdagi hodisani olish va kimga nima yuborishni aniqlash ----------
create or replace function public._push_claim(p_q bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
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
                 v_who || ' · ' || coalesce(s#>>'{customer,name}', '') || ' · ' || _som(v_tot), 'sale-' || a.ref, v_url);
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
      v := _push_to(_push_uids(array['admin', 'seller']), 'Saytdan yangi ariza' || coalesce(' №' || o.no, ''),
             coalesce(o.name, '') || ' · ' || coalesce(o.phone, '') || coalesce(' · ' || nullif(o.product_name, ''), ''),
             'site-' || o.id, '?go=site');

    elsif q.src = 'test' then
      v := _push_to(array[q.ref], 'MARMAR', 'Bildirishnomalar ishlayapti ✓', 'test', '?go=home');
    end if;
  exception when others then
    return jsonb_build_object('msgs', '[]'::jsonb, 'err', sqlerrm);
  end;
  return jsonb_build_object('msgs', v);
end $$;

-- yuborish natijasi: 404/410 — obuna eskirgan, oʻchiriladi
create or replace function public._push_result(p_res jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb; st int;
begin
  for r in select * from jsonb_array_elements(coalesce(p_res, '[]'::jsonb)) loop
    st := coalesce((r->>'status')::int, 0);
    if st between 200 and 299 then
      update push_subs set ok_at = now(), fails = 0, last_status = st, last_err = null where endpoint = r->>'endpoint';
    elsif st in (404, 410) then
      delete from push_subs where endpoint = r->>'endpoint';
    else
      update push_subs set fails = fails + 1, last_status = st, last_err = left(r->>'err', 300) where endpoint = r->>'endpoint';
    end if;
  end loop;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public._push_keys() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pub', pub, 'jwk', jwk) from push_keys where id = 1
$$;
create or replace function public._push_keys_init(p_pub text, p_jwk jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  insert into push_keys(id, pub, jwk) values (1, p_pub, p_jwk) on conflict (id) do nothing;
  return (select jsonb_build_object('pub', pub, 'jwk', jwk) from push_keys where id = 1);
end $$;

-- ---------- dastur uchun (xodim tokeni bilan) ----------
create or replace function public.push_pubkey() returns text
language sql stable security definer set search_path = public as $$
  select pub from push_keys where id = 1
$$;

create or replace function public.push_save(p_token text, p_sub jsonb, p_prefs jsonb default '{}'::jsonb, p_ua text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; v_ep text := p_sub->>'endpoint';
begin
  u := _me(p_token);
  if v_ep is null or length(v_ep) > 1000
     or v_ep !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|mozilla\.com|mozaws\.net|windows\.com)/'
     or coalesce(p_sub#>>'{keys,p256dh}', '') = '' or coalesce(p_sub#>>'{keys,auth}', '') = '' then
    raise exception 'COL';
  end if;
  insert into push_subs(endpoint, uid, sub, prefs, ua)
  values (v_ep, u->>'id', jsonb_build_object('endpoint', v_ep, 'keys', jsonb_build_object('p256dh', p_sub#>>'{keys,p256dh}', 'auth', p_sub#>>'{keys,auth}')),
          coalesce(p_prefs, '{}'::jsonb), left(coalesce(p_ua, ''), 200))
  on conflict (endpoint) do update set uid = excluded.uid, sub = excluded.sub, prefs = excluded.prefs, ua = excluded.ua, seen_at = now();
  -- bitta xodimda 5 tadan ortiq qurilma boʻlsa, eng eskilari oʻchadi
  delete from push_subs where uid = u->>'id'
     and endpoint not in (select endpoint from push_subs where uid = u->>'id' order by seen_at desc limit 5);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.push_del(p_token text, p_endpoint text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  delete from push_subs where endpoint = p_endpoint and uid = u->>'id';
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.push_test(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb;
begin
  u := _me(p_token);
  if not exists (select 1 from push_subs where uid = u->>'id') then raise exception 'NOSUB'; end if;
  if exists (select 1 from push_queue where src = 'test' and ref = u->>'id' and created_at > now() - interval '10 seconds') then
    raise exception 'WAIT';
  end if;
  perform _push_enqueue('test', u->>'id');
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public._uname(text), public._push_uids(text[], text), public._push_to(text[], text, text, text, text, boolean),
  public._push_enqueue(text, text), public._push_claim(bigint), public._push_result(jsonb), public._push_keys(), public._push_keys_init(text, jsonb)
  from public, anon, authenticated;
grant execute on function public._push_claim(bigint), public._push_result(jsonb), public._push_keys(), public._push_keys_init(text, jsonb)
  to service_role;
grant execute on function public.push_pubkey(), public.push_save(text, jsonb, jsonb, text), public.push_del(text, text), public.push_test(text)
  to anon, authenticated;
