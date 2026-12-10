-- Davomat filial joylashuvi bo'yicha:
--  * "Ishga keldim" faqat filial yonida (150 m, GPS aniqligi hisobga olinadi) bosiladi;
--  * ilova ochiq bo'lganda joylashuv tekshirib turiladi (att_ping): filialda bo'lsa "oxirgi ko'rilgan vaqt" yangilanadi,
--    filialdan uzoqlashsa — avtomatik "Ketdim" (vaqti: filialda oxirgi ko'rilgan vaqt);
--  * o'rnatish ishi bor kuni (usta qoidasi) filialdan chiqish "Ketdim" hisoblanmaydi;
--  * kecha "Ketdim" bosilmagan bo'lsa — kechagi oxirgi ko'rilgan vaqtda avtomatik yopiladi.
-- Filial koordinatalari sayt sozlamalaridan (admin panel → Sozlamalar → Filiallar: lat/lng).

create table if not exists public.att_seen (
  uid text primary key,
  at  timestamptz not null,
  lat double precision,
  lng double precision
);
alter table public.att_seen enable row level security;
revoke all on public.att_seen from anon, authenticated;

-- ikki nuqta orasidagi masofa, metr
create or replace function public._geo_m(a_lat float8, a_lng float8, b_lat float8, b_lng float8)
returns float8 language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(power(sin(radians(b_lat - a_lat) / 2), 2)
       + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2)))
$$;

-- xodim filialigacha masofa (filiali koordinatali bo'lsa — o'sha, aks holda eng yaqin filial); koordinata yo'q bo'lsa null
create or replace function public._branch_dist(p_branch text, p_lat float8, p_lng float8)
returns float8 language sql stable security definer set search_path to 'public' as $$
  with b as (
    select x->>'id' id, (x->>'lat')::float8 lat, (x->>'lng')::float8 lng
      from site_settings s, jsonb_array_elements(coalesce(s.value->'branches', '[]'::jsonb)) x
     where s.key = 'main' and coalesce(x->>'lat', '') <> '' and coalesce(x->>'lng', '') <> '')
  select min(_geo_m(p_lat, p_lng, b.lat, b.lng)) from b
   where coalesce(p_branch, '') = '' or b.id = p_branch or not exists(select 1 from b b2 where b2.id = p_branch)
$$;

-- bugun shu xodimga o'rnatish ishi bormi (usta qoidasi)
create or replace function public._install_day(p_uid text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists(
    select 1 from docs
     where col = 'sales' and not deleted and coalesce(data->>'status', '') <> 'cancelled'
       and data#>>'{install,installerId}' = p_uid
       and coalesce(data#>>'{install,needed}', 'false') = 'true'
       and (data#>>'{install,date}' = to_char(now() at time zone 'Asia/Tashkent', 'YYYY-MM-DD')
            or left(coalesce(data#>>'{install,doneAt}', ''), 10) = to_char(now() at time zone 'Asia/Tashkent', 'YYYY-MM-DD')))
$$;

-- oldingi kunlardan ochiq qolgan "Keldim"ni o'sha kuni oxirgi ko'rilgan vaqtda yopish
create or replace function public._att_close_old(p_uid text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare r record; v_seen timestamptz; v_end timestamptz;
begin
  select id, kind, at into r from act_log where uid = p_uid and kind in ('in', 'out') order by id desc limit 1;
  if r.kind = 'in' and r.at < _day0() then
    select at into v_seen from att_seen where uid = p_uid;
    v_end := (date_trunc('day', r.at at time zone 'Asia/Tashkent') + interval '1 day' - interval '1 second') at time zone 'Asia/Tashkent';
    insert into act_log(uid, kind, at, info)
    values (p_uid, 'out', greatest(r.at, least(coalesce(v_seen, r.at), v_end)),
            jsonb_build_object('auto', true, 'note', 'avtomatik: Ketdim bosilmagan'));
  end if;
end $$;

drop function if exists public.att_mark(text, text, text);
create or replace function public.att_mark(p_token text, p_kind text, p_note text default '',
                                           p_lat float8 default null, p_lng float8 default null, p_acc float8 default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb; v_last text; v_note text := left(trim(coalesce(p_note, '')), 200); v_dist float8; v_need boolean;
begin
  u := _me(p_token);
  if p_kind not in ('in', 'out') then raise exception 'COL'; end if;
  perform pg_advisory_xact_lock(hashtext('att:' || (u->>'id')));
  perform _att_close_old(u->>'id');
  select kind into v_last from act_log
   where uid = u->>'id' and kind in ('in', 'out') and at >= _day0() order by id desc limit 1;
  if p_kind = 'in' and v_last = 'in' then raise exception 'ATT_IN'; end if;
  if p_kind = 'out' and v_last is distinct from 'in' then raise exception 'ATT_OUT'; end if;
  if p_kind = 'in' then
    v_need := exists(select 1 from site_settings s, jsonb_array_elements(coalesce(s.value->'branches', '[]'::jsonb)) x
                      where s.key = 'main' and coalesce(x->>'lat', '') <> '');
    if v_need then
      if p_lat is null or p_lng is null then raise exception 'LOC_NEED'; end if;
      if coalesce(p_acc, 9999) > 300 then raise exception 'LOC_ACC'; end if;
      v_dist := _branch_dist(u->>'branch', p_lat, p_lng);
      if v_dist is not null and v_dist - least(p_acc, 100) > 150 then
        raise exception 'LOC_FAR:%', round(v_dist)::int;
      end if;
    end if;
    insert into att_seen(uid, at, lat, lng) values (u->>'id', clock_timestamp(), p_lat, p_lng)
    on conflict (uid) do update set at = excluded.at, lat = excluded.lat, lng = excluded.lng;
  end if;
  insert into act_log(uid, kind, info)
  values (u->>'id', p_kind,
          case when v_note <> '' then jsonb_build_object('note', v_note) else '{}'::jsonb end
          || case when v_dist is not null then jsonb_build_object('dist', round(v_dist)) else '{}'::jsonb end);
  return att_me(p_token);
end $function$;

-- ilova ochiq paytda joylashuv: filialdami yoki chiqib ketdimi
create or replace function public.att_ping(p_token text, p_lat float8, p_lng float8, p_acc float8 default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare u jsonb; r record; v_dist float8; v_seen timestamptz; v_out timestamptz; v_acc float8 := coalesce(p_acc, 9999);
begin
  u := _me(p_token);
  perform pg_advisory_xact_lock(hashtext('att:' || (u->>'id')));
  perform _att_close_old(u->>'id');
  select id, kind, at into r from act_log
   where uid = u->>'id' and kind in ('in', 'out') and at >= _day0() order by id desc limit 1;
  if r.kind is distinct from 'in' then return jsonb_build_object('state', 'out'); end if;
  if p_lat is null or p_lng is null then return jsonb_build_object('state', 'in'); end if;
  v_dist := _branch_dist(u->>'branch', p_lat, p_lng);
  if v_dist is null then return jsonb_build_object('state', 'in'); end if;
  -- filialda: oxirgi ko'rilgan vaqtni yangilash
  if v_dist - least(v_acc, 100) <= 150 then
    insert into att_seen(uid, at, lat, lng) values (u->>'id', clock_timestamp(), p_lat, p_lng)
    on conflict (uid) do update set at = excluded.at, lat = excluded.lat, lng = excluded.lng;
    return jsonb_build_object('state', 'in', 'inside', true, 'dist', round(v_dist));
  end if;
  -- noaniq joylashuv yoki chegaraga yaqin — hech narsa qilmaymiz
  if v_acc > 200 or v_dist - v_acc <= 250 then
    return jsonb_build_object('state', 'in', 'inside', null, 'dist', round(v_dist));
  end if;
  -- o'rnatish ishi bor kun — usta qoidasi: ishda hisoblanadi
  if _install_day(u->>'id') then
    return jsonb_build_object('state', 'in', 'inside', false, 'install', true, 'dist', round(v_dist));
  end if;
  select at into v_seen from att_seen where uid = u->>'id';
  v_out := greatest(r.at, coalesce(v_seen, r.at));
  insert into act_log(uid, kind, at, info)
  values (u->>'id', 'out', v_out, jsonb_build_object('auto', true, 'note', 'avtomatik: filialdan chiqdi', 'dist', round(v_dist)));
  return jsonb_build_object('state', 'out', 'auto', true, 'at', v_out, 'dist', round(v_dist));
end $function$;
