-- =====================================================================
-- Ichki dastur (/ustaxona): login urinishlarini cheklash.
-- Bitta login uchun 15 daqiqa ichida 10 ta noto'g'ri urinish bo'lsa —
-- 15 daqiqaga bloklanadi (parolni terib topishdan himoya).
--
-- Xatolar endi "raise exception" bilan emas, HTTP holat kodi (response.status)
-- bilan qaytariladi: aks holda tranzaksiya bekor bo'lib, xato urinish yozilmay qolardi.
-- Javob tanasi avvalgidek {"message":"BAD"} — ichki dastur "Login yoki parol noto'g'ri"
-- xabarini o'zgarishsiz ko'rsatadi. Muvaffaqiyatli kirish oqimi o'zgarmagan.
--
-- Qaytarish: supabase/rollback/20261217_phase3_rollback.sql (1-qism).
-- =====================================================================

create table if not exists public.login_fails (
  id    bigserial primary key,
  login text not null,
  at    timestamptz not null default now()
);
create index if not exists login_fails_login_at_idx on public.login_fails (login, at);
create index if not exists login_fails_at_idx on public.login_fails (at);
alter table public.login_fails enable row level security;
revoke all on public.login_fails from public, anon, authenticated;

create or replace function public.login(p_login text, p_pw text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare a accounts; v_tok text; v_act boolean;
        v_login text := lower(trim(coalesce(p_login, '')));
begin
  delete from login_fails where at < now() - interval '1 day';
  if (select count(*) from login_fails where login = v_login and at > now() - interval '15 minutes') >= 10 then
    perform set_config('response.status', '429', true);
    return jsonb_build_object('message', 'Juda koʻp notoʻgʻri urinish. 15 daqiqadan soʻng qayta urinib koʻring', 'code', 'TOO_MANY_LOGINS');
  end if;

  select * into a from accounts where login = v_login;
  if not found or a.pw <> crypt(coalesce(p_pw, ''), a.pw) then
    insert into login_fails(login) values (v_login);
    perform pg_sleep(0.4);
    perform set_config('response.status', '400', true);
    return jsonb_build_object('message', 'BAD', 'code', 'BAD');
  end if;

  select coalesce((data->>'active')::boolean, true) into v_act from docs where col = 'users' and id = a.id and not deleted;
  if v_act is not true then raise exception 'INACTIVE'; end if;
  delete from login_fails where login = v_login;
  delete from sessions where last_at < now() - interval '90 days';
  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into sessions(token, uid) values (v_tok, a.id);
  return jsonb_build_object('token', v_tok, 'id', a.id);
end $function$;
