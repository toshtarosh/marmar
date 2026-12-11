-- "Mijoz tasdiqladi" bosqichi va yozuv qulfi.
--  * sale_approve    — sotuvchi/operator/admin: mijoz eskizni tasdiqladi -> marhum ismi, sanalar va yozuv matni qulflanadi
--  * sale_unlock     — faqat admin: qulfni ochadi (sababi tarixga yoziladi)
--  * sale_text_edit  — qulf yopiq bo'lmasa: ism, sanalar, yozuv matnini o'zgartiradi; nima o'zgargani tarixga yoziladi
-- Tasdiq va tarix savdoning yuqori darajadagi "approval" va "textLog" kalitlarida saqlanadi
-- (patch_doc bu kalitlarni o'zgartira olmaydi). Mavjud savdolar o'zgartirilmaydi.

create or replace function public.sale_approve(p_token text, p_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; r text; d jsonb; v_at text; v_log jsonb;
begin
  u := _me(p_token); r := u->>'role';
  select data into d from docs where col = 'sales' and id = p_id and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  if not (r = 'admin'
          or (r = 'operator' and case when jsonb_typeof(d->'design') = 'object' then coalesce(d#>>'{design,needed}', 'false') = 'true'
                                      else coalesce(btrim(d->>'engraving'), '') <> '' end)
          or (r = 'seller' and d->>'sellerId' = u->>'id')) then
    raise exception 'ROLE';
  end if;
  if coalesce(d->>'status', '') = 'cancelled' then raise exception 'CANCELLED'; end if;
  if jsonb_typeof(d->'approval') = 'object' then return d || jsonb_build_object('id', p_id); end if;
  v_at := to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_log := case when jsonb_typeof(d->'textLog') = 'array' then d->'textLog' else '[]'::jsonb end
           || jsonb_build_array(jsonb_build_object('at', v_at, 'by', u->>'id', 'kind', 'approve'));
  v_log := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(v_log) with ordinality t(x, i)
             where i > jsonb_array_length(v_log) - 100);
  d := d || jsonb_build_object('approval', jsonb_build_object('at', v_at, 'by', u->>'id'), 'textLog', v_log);
  update docs set data = d, updated_at = clock_timestamp() where col = 'sales' and id = p_id;
  return d || jsonb_build_object('id', p_id);
end $$;

create or replace function public.sale_unlock(p_token text, p_id text, p_reason text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; d jsonb; v_at text; v_log jsonb;
begin
  u := _me(p_token);
  if u->>'role' <> 'admin' then raise exception 'ROLE'; end if;
  select data into d from docs where col = 'sales' and id = p_id and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  if jsonb_typeof(d->'approval') is distinct from 'object' then raise exception 'NOT_APPROVED'; end if;
  v_at := to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_log := case when jsonb_typeof(d->'textLog') = 'array' then d->'textLog' else '[]'::jsonb end
           || jsonb_build_array(jsonb_build_object('at', v_at, 'by', u->>'id', 'kind', 'unlock',
                                                   'reason', left(btrim(coalesce(p_reason, '')), 300), 'was', d->'approval'));
  v_log := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(v_log) with ordinality t(x, i)
             where i > jsonb_array_length(v_log) - 100);
  d := (d - 'approval') || jsonb_build_object('textLog', v_log);
  update docs set data = d, updated_at = clock_timestamp() where col = 'sales' and id = p_id;
  return d || jsonb_build_object('id', p_id);
end $$;

create or replace function public.sale_text_edit(p_token text, p_id text, p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare u jsonb; r text; d jsonb; v_at text; v_log jsonb; v_dec jsonb; v_ch jsonb := '[]'::jsonb;
        k text; v_old text; v_new text;
begin
  u := _me(p_token); r := u->>'role';
  if jsonb_typeof(p_patch) is distinct from 'object'
     or exists(select 1 from jsonb_object_keys(p_patch) x where x not in ('name', 'born', 'died', 'engraving')) then
    raise exception 'COL';
  end if;
  select data into d from docs where col = 'sales' and id = p_id and not deleted for update;
  if d is null then raise exception 'NOSALE'; end if;
  if not (r = 'admin'
          or (r = 'operator' and case when jsonb_typeof(d->'design') = 'object' then coalesce(d#>>'{design,needed}', 'false') = 'true'
                                      else coalesce(btrim(d->>'engraving'), '') <> '' end)
          or (r = 'seller' and d->>'sellerId' = u->>'id')) then
    raise exception 'ROLE';
  end if;
  if coalesce(d->>'status', '') = 'cancelled' then raise exception 'CANCELLED'; end if;
  if jsonb_typeof(d->'approval') = 'object' then raise exception 'LOCKED'; end if;
  v_dec := case when jsonb_typeof(d->'deceased') = 'object' then d->'deceased' else '{}'::jsonb end;
  foreach k in array array['name', 'born', 'died', 'engraving'] loop
    continue when not (p_patch ? k);
    v_new := coalesce(p_patch->>k, '');
    if k = 'engraving' then v_new := left(v_new, 4000); v_old := coalesce(d->>'engraving', '');
    else v_new := left(btrim(v_new), case when k = 'name' then 200 else 40 end); v_old := coalesce(v_dec->>k, '');
    end if;
    continue when v_new = v_old;
    if k in ('born', 'died') and v_new <> '' and v_new !~ '^([0-3][0-9]\.[01][0-9]\.[12][0-9]{3}|[01][0-9]\.[12][0-9]{3}|[12][0-9]{3})$' then
      raise exception 'BAD_DATE';
    end if;
    v_ch := v_ch || jsonb_build_array(jsonb_build_object('f', k, 'old', v_old, 'new', v_new));
    if k = 'engraving' then d := d || jsonb_build_object('engraving', v_new);
    else v_dec := v_dec || jsonb_build_object(k, v_new);
    end if;
  end loop;
  if jsonb_array_length(v_ch) = 0 then return d || jsonb_build_object('id', p_id); end if;
  v_at := to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"');
  v_log := case when jsonb_typeof(d->'textLog') = 'array' then d->'textLog' else '[]'::jsonb end
           || jsonb_build_array(jsonb_build_object('at', v_at, 'by', u->>'id', 'kind', 'edit', 'changes', v_ch));
  v_log := (select coalesce(jsonb_agg(x order by i), '[]'::jsonb) from jsonb_array_elements(v_log) with ordinality t(x, i)
             where i > jsonb_array_length(v_log) - 100);
  d := d || jsonb_build_object('deceased', v_dec, 'textLog', v_log);
  update docs set data = d, updated_at = clock_timestamp() where col = 'sales' and id = p_id;
  return d || jsonb_build_object('id', p_id);
end $$;
