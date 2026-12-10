-- Padakolnik: yetkazib berish (narxi kelishilgach savdo sahifasida yoziladi)
--   1) patch_doc: savdoga 'delivery' maydonini yozishga ruxsat (sotuvchi va admin)
--   2) _push_claim: bildirishnomadagi jami summaga yetkazish narxi qoʻshiladi

create or replace function public.patch_doc(p_token text, p_col text, p_id text, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u jsonb; r text;
begin
  u := _me(p_token);
  r := u->>'role';
  if p_col <> 'sales' or jsonb_typeof(p_patch) <> 'object' then raise exception 'COL'; end if;
  if exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('install', 'design', 'handover', 'archived', 'delivery')) then raise exception 'ROLE'; end if;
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

do $mig$
declare d text; a text; b text;
begin
  d := pg_get_functiondef('public._push_claim(bigint)'::regprocedure);
  a := $s$coalesce((s#>>'{install,price}')::numeric, 0) else 0 end$s$;
  b := a || $s$ + case when s#>>'{delivery,needed}' = 'true' then coalesce((s#>>'{delivery,price}')::numeric, 0) else 0 end$s$;
  if position('{delivery,price}' in d) > 0 then return; end if;
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'push_claim: kutilgan matn topilmadi'; end if;
  execute replace(d, a, b);
end $mig$;
