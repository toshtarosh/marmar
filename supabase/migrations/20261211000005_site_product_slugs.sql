-- Mahsulot sahifalari uchun o'qiladigan manzil: /mahsulot/granit-100-50 (UUID o'rniga).
-- slug nomdan avtomatik yasaladi (lotin, kichik harf, defis) va keyin o'zgarmaydi —
-- nom o'zgarsa ham eski havolalar buzilmaydi. Takrorlansa -2, -3 qo'shiladi.

alter table public.site_products add column if not exists slug text;

create or replace function public.site_slugify(p text)
returns text language plpgsql immutable set search_path = public as $$
declare s text := lower(coalesce(p, '')); k text[]; v text[]; i int;
begin
  -- o'zbek lotinidagi tutuq belgilari (oʻ, gʻ, ʼ)
  s := regexp_replace(s, '[ʻʼ‘’`''"]', '', 'g');
  k := array['щ','ш','ч','ц','ю','я','ё','ж','х','ҳ','ў','қ','ғ','ъ','ь','а','б','в','г','д','е','з','и','й','к','л','м','н','о','п','р','с','т','у','ф','ы','э'];
  v := array['sh','sh','ch','ts','yu','ya','yo','j','x','h','o','q','g','','','a','b','v','g','d','e','z','i','y','k','l','m','n','o','p','r','s','t','u','f','i','e'];
  for i in 1 .. array_length(k, 1) loop s := replace(s, k[i], v[i]); end loop;
  s := translate(s, 'àáâäãåèéêëìíîïòóôöõùúûüçñ', 'aaaaaaeeeeiiiiooooouuuucn');
  s := regexp_replace(s, '[^a-z0-9]+', '-', 'g');
  s := btrim(s, '-');
  s := btrim(left(s, 80), '-');
  return s;
end $$;

create or replace function public._site_product_slug(p_name text, p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare base text := public.site_slugify(p_name); cand text; n int := 1;
begin
  if base = '' or base ~ '^[0-9a-f]{8}-[0-9a-f]{4}-' then base := 'mahsulot'; end if;
  cand := base;
  while exists(select 1 from site_products where slug = cand and id is distinct from p_id) loop
    n := n + 1; cand := base || '-' || n;
  end loop;
  return cand;
end $$;

create or replace function public._site_products_slug_trg()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.slug is null or btrim(new.slug) = '' then
    new.slug := public._site_product_slug(new.name_uz, new.id);
  elsif tg_op = 'INSERT' or new.slug is distinct from old.slug then
    new.slug := public.site_slugify(new.slug);
    if new.slug = '' then new.slug := public._site_product_slug(new.name_uz, new.id); end if;
  end if;
  return new;
end $$;

drop trigger if exists site_products_slug on public.site_products;
create trigger site_products_slug before insert or update on public.site_products
  for each row execute function public._site_products_slug_trg();

-- mavjud mahsulotlarga slug (eskilaridan boshlab, tartib bo'yicha)
do $$
declare r record;
begin
  for r in select id from public.site_products where slug is null or btrim(slug) = '' order by visible desc, sort, created_at loop
    update public.site_products set slug = '' where id = r.id;
  end loop;
end $$;

alter table public.site_products alter column slug set not null;
create unique index if not exists site_products_slug_uidx on public.site_products(slug);

revoke execute on function public._site_product_slug(text, uuid) from public, anon, authenticated;
revoke execute on function public._site_products_slug_trg() from public, anon, authenticated;
