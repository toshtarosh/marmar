-- Saytning ma'lumot sahifalari va maqolalar (admin paneldan tahrirlanadi)
--   kind = 'page'    — Xizmatlar, Uzoqdan buyurtma, Shartlar, Portret, Tosh turlari
--   kind = 'faq'     — Ko'p so'raladigan savollar ("## Savol" + javob)
--   kind = 'article' — Maqolalar (/maqolalar/<slug>)
create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  kind text not null default 'page' check (kind in ('page', 'faq', 'article')),
  title_uz text not null default '',
  title_ru text not null default '',
  desc_uz text not null default '',
  desc_ru text not null default '',
  body_uz text not null default '',
  body_ru text not null default '',
  image text not null default '',
  visible boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid
);

alter table public.site_pages enable row level security;

drop policy if exists pages_read on public.site_pages;
create policy pages_read on public.site_pages for select to anon, authenticated
  using (visible or public.site_can('content'));

drop policy if exists pages_write on public.site_pages;
create policy pages_write on public.site_pages for all to authenticated
  using (public.site_can('content')) with check (public.site_can('content'));

grant select on public.site_pages to anon, authenticated;
grant insert, update, delete on public.site_pages to authenticated;

create or replace function public._site_pages_touch() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists site_pages_touch on public.site_pages;
create trigger site_pages_touch before insert or update on public.site_pages
  for each row execute function public._site_pages_touch();
revoke execute on function public._site_pages_touch() from public, anon, authenticated;

-- Katalogni turlarga ajratish: vertikal, gorizontal, ikki kishilik, oilaviy, bolalar, portretli
alter table public.site_products add column if not exists types text[] not null default '{}';
