import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Brush, Calculator, Gem, Hammer, Images, Leaf, Mountain, Newspaper, PackageSearch, PenLine, PenTool, Phone, Ruler, Search, Send, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { useSite } from '../../lib/site';
import { phoneHref, telegramHref } from '../../lib/format';
import { Empty, ProductTile, Reveal, SectionHead } from '../ui';
import Landscape from '../Landscape';
import { SEASON, SEASON_NAME, greeting } from '../season';
import { NewsStrip } from '../../features/News';
import { ReviewsBlock } from '../../features/Reviews';

const CAT_ICONS = [Mountain, Gem, PenTool, Brush, Sparkles];

function Hero() {
  const { sections, block, t, lang } = useSite();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const b = block(sections.find((s) => s.key === 'app_hero'));
  const go = (e: FormEvent) => { e.preventDefault(); nav(q.trim() ? `/katalog?q=${encodeURIComponent(q.trim())}` : '/katalog'); };
  return (
    <section className="relative">
      <div className="relative mx-3 mt-1 overflow-hidden rounded-[30px]" style={{ boxShadow: 'var(--shadow)' }}>
        <Landscape season={SEASON} className="h-[330px]" />
        <div className="absolute inset-x-0 top-0 px-5 pt-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-[12px] font-bold text-[color:var(--ink)] backdrop-blur">
            <Leaf size={13} className="n-acc" />{greeting(lang)} · {SEASON_NAME[SEASON][lang]}
          </div>
          {b.title && <h1 className="n-title mt-3 max-w-[16ch] text-[31px] [text-shadow:0_1px_18px_rgba(255,255,255,.65)]">{b.title}</h1>}
        </div>
      </div>
      <form onSubmit={go} className="relative z-10 -mt-7 px-6">
        <label className="n-search">
          <Search size={20} className="shrink-0 text-[color:var(--ink3)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('app.search_ph')} enterKeyHint="search" aria-label={t('app.search_ph')} />
        </label>
      </form>
      {b.subtitle && <p className="n-muted mx-6 mt-4 text-[15px] leading-relaxed">{b.subtitle}</p>}
    </section>
  );
}

function QuickActions() {
  const { t, settings } = useSite();
  const items = [
    { key: 'cat', label: t('app.quick.catalog'), icon: Gem, to: '/katalog' },
    { key: 'con', label: t('nav.constructor'), icon: PenLine, to: '/konstruktor' },
    settings.calc.enabled && { key: 'calc', label: t('nav.calc'), icon: Calculator, to: '/kalkulyator' },
    { key: 'track', label: t('app.quick.track'), icon: PackageSearch, to: '/kuzatish' },
    { key: 'works', label: t('app.quick.works'), icon: Images, to: '/ishlar' },
    // 4×2 to'r: padakolnik yoqilgan bo'lsa yangiliklar o'rnida (yangiliklar pastda alohida tasmada bor)
    settings.sill.enabled
      ? { key: 'sill', label: t('nav.sill'), icon: Ruler, to: '/padakolnik' }
      : { key: 'news', label: t('nav.news'), icon: Newspaper, to: '/yangiliklar' },
    settings.phones[0] && { key: 'call', label: t('app.quick.call'), icon: Phone, href: phoneHref(settings.phones[0]) },
    settings.telegram && { key: 'tg', label: 'Telegram', icon: Send, href: telegramHref(settings.telegram), ext: true },
  ].filter(Boolean) as { key: string; label: string; icon: typeof Gem; to?: string; href?: string; ext?: boolean }[];
  return (
    <section className="mt-6 grid grid-cols-4 gap-x-2 gap-y-4 px-4">
      {items.map((it) => {
        const inner = (
          <>
            <span className="g-ico !h-14 !w-14 !rounded-[20px]"><it.icon size={24} /></span>
            <span className="mt-1.5 line-clamp-2 text-center text-[12px] font-bold leading-tight text-[color:var(--ink)]">{it.label}</span>
          </>
        );
        return it.to
          ? <Link key={it.key} to={it.to} className="n-press flex flex-col items-center">{inner}</Link>
          : <a key={it.key} href={it.href} target={it.ext ? '_blank' : undefined} rel={it.ext ? 'noopener noreferrer' : undefined} className="n-press flex flex-col items-center">{inner}</a>;
      })}
    </section>
  );
}

function Categories() {
  const { categories, products, loc, t } = useSite();
  if (!categories.length) return null;
  return (
    <section className="mt-9">
      <SectionHead title={t('app.cats')} to="/katalog" />
      <div className="no-scrollbar snap-x-mand flex scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
        {categories.map((c, i) => {
          const Icon = CAT_ICONS[i % CAT_ICONS.length];
          const img = products.find((p) => p.category_id === c.id && p.images[0])?.images[0];
          const n = products.filter((p) => p.category_id === c.id).length;
          return (
            <Link key={c.id} to={`/katalog?cat=${c.id}`} className="n-card n-press snap-start-al flex w-[148px] shrink-0 flex-col overflow-hidden">
              <div className="relative h-[92px]" style={{ background: 'linear-gradient(160deg, var(--sky) 0%, var(--acc-soft) 100%)' }}>
                {img
                  ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
                  : <span className="absolute inset-0 grid place-items-center text-[color:var(--acc-d)]"><Icon size={30} strokeWidth={1.7} /></span>}
              </div>
              <div className="flex flex-1 flex-col justify-between p-3">
                <div className="line-clamp-2 text-[14px] font-bold leading-snug">{loc(c, 'name')}</div>
                {n > 0 && <div className="n-muted mt-1 text-[12px] font-semibold">{n} {t('app.models')}</div>}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Popular() {
  const { products, t, sections, block } = useSite();
  const featured = products.filter((p) => p.featured);
  const list = (featured.length ? featured : products).slice(0, 10);
  const b = block(sections.find((s) => s.key === 'app_products'));
  if (!list.length) return null;
  return (
    <section className="mt-9">
      <SectionHead title={t('app.popular')} subtitle={b.subtitle} to="/katalog" />
      {list.length > 2 ? (
        <div className="no-scrollbar snap-x-mand flex scroll-px-5 gap-3 overflow-x-auto px-5 pb-3">
          {list.map((p) => <ProductTile key={p.id} p={p} wide />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4">{list.map((p) => <ProductTile key={p.id} p={p} />)}</div>
      )}
    </section>
  );
}

function Benefits() {
  const { t } = useSite();
  const items = [
    { icon: Mountain, k: 'b1' }, { icon: PenTool, k: 'b2' }, { icon: Hammer, k: 'b3' }, { icon: Wallet, k: 'b4' },
  ];
  return (
    <section className="mt-10">
      <SectionHead title={t('app.benefits')} />
      <div className="grid grid-cols-2 gap-3 px-4">
        {items.map((it, i) => (
          <Reveal key={it.k} delay={i * 70}>
            <div className="n-card h-full p-4">
              <span className="n-soft grid h-11 w-11 place-items-center rounded-[14px] text-[color:var(--acc-d)]"><it.icon size={21} /></span>
              <div className="mt-3 text-[15px] font-bold leading-snug">{t(`app.${it.k}.t`)}</div>
              <div className="n-muted mt-1 text-[13px] leading-snug">{t(`app.${it.k}.d`)}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Steps() {
  const { t } = useSite();
  return (
    <section className="mt-10">
      <SectionHead title={t('app.steps')} />
      <div className="n-card mx-4 p-2">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="flex gap-3.5 rounded-[16px] p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[color:var(--acc)] text-[15px] font-extrabold text-white">{n}</span>
            <div className="min-w-0 pt-0.5">
              <div className="text-[15px] font-bold leading-snug">{t(`app.s${n}.t`)}</div>
              <div className="n-muted mt-0.5 text-[13px] leading-snug">{t(`app.s${n}.d`)}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function WorksPreview() {
  const { gallery, t, sections, block } = useSite();
  if (!gallery.length) return null;
  const b = block(sections.find((s) => s.key === 'app_gallery'));
  return (
    <section className="mt-10">
      <SectionHead title={b.title || t('app.tab.works')} subtitle={b.subtitle} to="/ishlar" />
      <div className="grid grid-cols-3 gap-2 px-4">
        {gallery.slice(0, 6).map((m, i) => (
          <Link key={m.id} to="/ishlar" className={`n-press overflow-hidden rounded-[16px] ${i === 0 ? 'col-span-2 row-span-2' : ''}`}>
            <img src={m.url} alt="" loading="lazy" className="aspect-square h-full w-full object-cover" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function ConsultCard() {
  const { t, settings } = useSite();
  return (
    <section className="mt-10 px-4">
      <div className="relative overflow-hidden rounded-[26px] p-6 text-white" style={{ background: 'linear-gradient(150deg, var(--acc) 0%, var(--acc-d) 100%)', boxShadow: 'var(--shadow)' }}>
        <ShieldCheck size={26} className="opacity-90" />
        <div className="n-serif mt-3 text-[24px] font-semibold leading-tight">{t('app.cta.title')}</div>
        <p className="mt-2 text-[14px] leading-relaxed text-white/85">{t('app.cta.text')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn !bg-white !bg-none !text-[color:var(--acc-d)] !shadow-none"><Phone size={17} />{t('app.quick.call')}</a>}
          <Link to="/ariza" className="n-btn !bg-white/15 !bg-none !shadow-none ring-1 ring-white/30">{t('app.form')}</Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { settings, products, t } = useSite();
  return (
    <>
      <Hero />
      <QuickActions />
      <NewsStrip className="mt-9" />
      <Categories />
      <Popular />
      {!products.length && (
        <div className="mt-9"><Empty icon={<Gem size={28} />} title={t('app.catalog_soon')} text={t('app.catalog_soon_d')} /></div>
      )}
      <Benefits />
      <Steps />
      <WorksPreview />
      <section className="mt-10 px-4"><ReviewsBlock limit={3} /></section>
      <ConsultCard />
      <footer className="n-muted mt-10 px-5 text-center text-[12px]">
        <div className="n-serif text-[16px] font-semibold tracking-[0.14em] text-[color:var(--ink)]">{settings.site_name}</div>
        <div className="mt-1">© {new Date().getFullYear()}</div>
      </footer>
    </>
  );
}
