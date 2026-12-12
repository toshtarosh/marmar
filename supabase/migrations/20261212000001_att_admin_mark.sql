-- Admin xodimga "Ishga keldi" ni qo'lda belgilaydi (GPS ishlamagan kunlar uchun).
-- Sababi majburiy; yozuv act_log'ga odatdagi 'in' sifatida tushadi (davomat, oylik hisobi
-- bir xil ishlaydi), info'da: manual=true, by=admin id, reason. att_mark va uning
-- chegaralari (aniqlik 300 m, radius 150 m) o'zgartirilmaydi.
create or replace function public.att_admin_mark(p_token text, p_uid text, p_reason text, p_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; w jsonb; v_last record; v_reason text := left(btrim(coalesce(p_reason, '')), 200);
        v_at timestamptz := coalesce(p_at, clock_timestamp());
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  if length(v_reason) < 3 then raise exception 'REASON'; end if;
  select data || jsonb_build_object('id', id) into w from docs where col = 'users' and id = p_uid and not deleted;
  if w is null or coalesce(w->>'active', 'true') = 'false' then raise exception 'NOUSER'; end if;
  if not (coalesce(w->>'role', '') in ('seller', 'operator')
          or coalesce(jsonb_typeof(w->'roles') = 'array' and (w->'roles' ? 'seller' or w->'roles' ? 'operator'), false)) then
    raise exception 'NOT_ATT';
  end if;
  perform pg_advisory_xact_lock(hashtext('att:' || p_uid));
  perform _att_close_old(p_uid);
  select kind, at into v_last from act_log
   where uid = p_uid and kind in ('in', 'out') and at >= _day0() order by id desc limit 1;
  if v_last.kind = 'in' then raise exception 'ATT_IN'; end if;
  -- vaqt: bugun, hozirgacha va oxirgi "ketdi" dan keyin
  if v_at < _day0() or v_at > clock_timestamp() + interval '1 minute' or (v_last.at is not null and v_at < v_last.at) then
    raise exception 'BAD_TIME';
  end if;
  v_at := least(v_at, clock_timestamp());
  -- avtomatik "Ketdim" eski joylashuv vaqtiga qaytib ketmasin
  insert into att_seen(uid, at, lat, lng) values (p_uid, v_at, null, null)
  on conflict (uid) do update set at = excluded.at, lat = excluded.lat, lng = excluded.lng;
  insert into act_log(uid, kind, at, info)
  values (p_uid, 'in', v_at, jsonb_build_object('note', 'Admin belgiladi: ' || v_reason, 'manual', true, 'by', u->>'id', 'reason', v_reason));
  return jsonb_build_object('ok', true, 'at', v_at);
end $$;
