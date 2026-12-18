-- =====================================================================
-- 4-bosqich: portfolio, toifalar uchun SEO maydonlari, bosh sahifa hero
-- matni (brief bo'yicha) va bosh sahifa bo'limlari tartibi.
-- Hozirgi (eski) sayt kodi bilan ham mos: yangi maydonlarni u e'tiborsiz qoldiradi.
-- Qaytarish: supabase/rollback/20261218_phase4_rollback.sql
-- =====================================================================

-- 1) Portfolio: tayyorlangan ishlar (foto, nomi, materiali, o'lchami, dizayni, hududi)
create table if not exists public.site_portfolio (
  id          uuid primary key default gen_random_uuid(),
  title_uz    text not null,
  title_ru    text not null default '',
  material_uz text not null default '',
  material_ru text not null default '',
  size        text not null default '',
  design_uz   text not null default '',
  design_ru   text not null default '',
  region_uz   text not null default '',
  region_ru   text not null default '',
  images      jsonb not null default '[]'::jsonb,   -- ["https://.../site-media/portfolio/...", ...]
  alt_uz      text not null default '',
  alt_ru      text not null default '',
  product_id  uuid references public.site_products(id) on delete set null,
  visible     boolean not null default true,
  sort        int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
create index if not exists site_portfolio_sort_idx on public.site_portfolio(visible, sort);

alter table public.site_portfolio enable row level security;
drop policy if exists portfolio_read on public.site_portfolio;
create policy portfolio_read on public.site_portfolio for select to anon, authenticated
  using (visible or public.site_can('products'));
drop policy if exists portfolio_write on public.site_portfolio;
create policy portfolio_write on public.site_portfolio for all to authenticated
  using (public.site_can('products')) with check (public.site_can('products'));
revoke all on public.site_portfolio from anon, authenticated;
grant select on public.site_portfolio to anon, authenticated;
grant insert, update, delete on public.site_portfolio to authenticated;

drop trigger if exists site_portfolio_touch on public.site_portfolio;
create trigger site_portfolio_touch before update on public.site_portfolio
  for each row execute function public.site_touch_trg();
drop trigger if exists site_portfolio_audit on public.site_portfolio;
create trigger site_portfolio_audit after insert or update or delete on public.site_portfolio
  for each row execute function public.site_audit_trg();

-- 2) Toifalar: sarlavha, izoh va kirish matni (bo'sh bo'lsa sayt standart matnni ishlatadi)
alter table public.site_categories
  add column if not exists seo_title_uz text not null default '',
  add column if not exists seo_title_ru text not null default '',
  add column if not exists seo_desc_uz  text not null default '',
  add column if not exists seo_desc_ru  text not null default '',
  add column if not exists intro_uz     text not null default '',
  add column if not exists intro_ru     text not null default '';

-- 3) Bosh sahifa hero: brief'dagi H1, shior, tavsif va tugmalar (admin panelda tahrirlanadi)
update public.site_sections
   set content = content
     || jsonb_build_object('btn1_link', '/katalog', 'btn2_link', '/kalkulyator')
     || jsonb_build_object('uz', coalesce(content->'uz', '{}'::jsonb) || jsonb_build_object(
          'title', 'Granit va marmardan qabr toshlari — MARMAR',
          'tagline', 'Xotirani ehtirom bilan abadiylashtiramiz.',
          'subtitle', 'Granit va marmardan qabr usti yodgorliklarini tayyorlash, portret va yozuvlarni gravirovka qilish hamda professional oʻrnatish xizmatlari.',
          'btn1', 'Katalogni koʻrish',
          'btn2', 'Narxni hisoblash'))
     || jsonb_build_object('ru', coalesce(content->'ru', '{}'::jsonb) || jsonb_build_object(
          'title', 'Памятники из гранита и мрамора — MARMAR',
          'tagline', 'Сохраняем память с уважением.',
          'subtitle', 'Изготовление надгробных памятников из гранита и мрамора, гравировка портретов и надписей, профессиональная установка.',
          'btn1', 'Смотреть каталог',
          'btn2', 'Рассчитать цену'))
 where key = 'hero';

-- 4) Bosh sahifa tartibi (brief): katalog -> ... -> portfolio -> ... -> ish jarayoni -> ... -> aloqa
update public.site_sections set sort = 3 where key = 'gallery';
update public.site_sections set sort = 4 where key = 'process';
update public.site_sections set sort = 5 where key = 'about';
