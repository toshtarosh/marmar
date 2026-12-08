import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Leaf, MapPin, Phone, Send, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref, telegramHref } from '../lib/format';
import type { Section } from '../lib/types';
import ProductCard from './ProductCard';
import OrderForm from './OrderForm';
import Branches from '../features/Branches';
import Landscape from '../app/Landscape';
import { SEASON, SEASON_NAME } from '../app/season';

/** Desktop va mobil uchun alohida rasm. */
export function Picture({ src, mobile, alt, className }: { src?: string; mobile?: string; alt: string; className?: string }) {
  if (!src && !mobile) return null;
  return (
    <picture>
      {mobile && <source media="(max-width: 767px)" srcSet={mobile} />}
      <img src={src || mobile} alt={alt} className={className} />
    </picture>
  );
}

function SmartLink({ to, className, children }: { to: string; className: string; children: ReactNode }) {
  if (!to) return null;
  if (/^(https?:|tel:|mailto:)/.test(to)) return <a href={to} className={className} target={to.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{children}</a>;
  const path = to.startsWith('#') ? '/' + to : to;
  return <Link to={path} className={className}>{children}</Link>;
}

function Head({ title, subtitle, center }: { title?: string; subtitle?: string; center?: boolean }) {
  if (!title && !subtitle) return null;
  return (
    <div className={cls('mb-8 md:mb-12', center && 'text-center')}>
      <div className={cls('gold-line mb-4', center && 'mx-auto')} />
      {title && <h2 className="section-title">{title}</h2>}
      {subtitle && <p className={cls('n-muted mt-3 max-w-2xl text-base md:text-lg', center && 'mx-auto')}>{subtitle}</p>}
    </div>
  );
}

const Empty = ({ children }: { children: ReactNode }) => <p className="n-card n-muted p-10 text-center">{children}</p>;

export function HeroSection({ s }: { s: Section }) {
  const { block, lang } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="relative px-3 pt-3 md:px-6 md:pt-6">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[30px] md:rounded-[40px]" style={{ boxShadow: 'var(--shadow)' }}>
        <Landscape season={SEASON} className="h-[66vh] min-h-[500px] md:h-[80vh] md:min-h-[600px]" />
        <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-10 md:flex-row md:items-start md:p-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3.5 py-1.5 text-[13px] font-bold backdrop-blur">
              <Leaf size={14} className="n-acc" />{SEASON_NAME[SEASON][lang]}
            </div>
            {b.title && <h1 className="n-serif mt-4 text-[40px] font-semibold leading-[1.04] text-[color:var(--ink)] [text-shadow:0_1px_24px_rgba(255,255,255,.7)] sm:text-6xl md:text-7xl">{b.title}</h1>}
            {b.subtitle && <p className="mt-4 max-w-xl rounded-2xl bg-white/70 p-4 text-[15px] leading-relaxed text-[color:var(--ink)] backdrop-blur sm:text-lg md:bg-white/60">{b.subtitle}</p>}
          </div>
          <div className="flex flex-wrap gap-3 md:hidden">
            {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold min-w-0 flex-1 whitespace-nowrap !px-4">{b.btn1}<ArrowRight size={16} /></SmartLink>}
            {b.btn2 && <SmartLink to={c.btn2_link || '/katalog'} className="btn-ghost whitespace-nowrap !px-5">{b.btn2}</SmartLink>}
          </div>
          {hasImg && (
            <div className="hidden w-[34%] shrink-0 overflow-hidden rounded-[28px] shadow-2xl ring-4 ring-white/70 md:block">
              <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="aspect-[4/5] w-full object-cover" />
            </div>
          )}
        </div>
        <div className="absolute bottom-10 left-14 hidden gap-3 md:flex">
          {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold !min-h-[54px] !px-7 !text-base">{b.btn1}<ArrowRight size={18} /></SmartLink>}
          {b.btn2 && <SmartLink to={c.btn2_link || '/katalog'} className="btn-ghost !min-h-[54px] !px-7 !text-base">{b.btn2}</SmartLink>}
        </div>
      </div>
    </section>
  );
}

export function ProductsSection({ s }: { s: Section }) {
  const { block, products, categories, t, loc } = useSite();
  const b = block(s);
  const [cat, setCat] = useState('');
  const featured = products.filter((p) => p.featured);
  const base = cat ? products.filter((p) => p.category_id === cat) : (featured.length ? featured : products);
  const list = base.slice(0, 8);
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <Head title={b.title} subtitle={b.subtitle} />
      {categories.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button onClick={() => setCat('')} className={cls('n-chip', !cat && 'on')}>{t('catalog.all')}</button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cls('n-chip', cat === c.id && 'on')}>{loc(c, 'name')}</button>
          ))}
        </div>
      )}
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <Empty>{t('catalog.empty')}</Empty>}
      {products.length > 0 && (
        <div className="mt-10 text-center"><Link to="/katalog" className="btn-ghost">{t('btn.all_products')}<ArrowRight size={16} /></Link></div>
      )}
    </section>
  );
}

export function AboutSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="px-3 md:px-6">
      <div className={cls('n-card mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 sm:px-10 md:py-16', hasImg && 'md:grid-cols-2 md:gap-16')}>
        {hasImg && <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="aspect-[4/5] w-full rounded-[24px] object-cover" />}
        <div>
          <Head title={b.title} />
          {b.body && <div className="n-muted -mt-2 whitespace-pre-line text-base leading-relaxed md:text-lg">{b.body}</div>}
        </div>
      </div>
    </section>
  );
}

export function ProcessSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const steps = b.steps || [];
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <Head title={b.title} subtitle={b.subtitle} center />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((st, i) => (
          <div key={i} className="n-card relative p-6">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[color:var(--acc)] text-lg font-extrabold text-white">{i + 1}</span>
            <h3 className="mt-4 text-lg font-bold">{st.t}</h3>
            <p className="n-muted mt-2 text-sm leading-relaxed">{st.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function GallerySection({ s }: { s: Section }) {
  const { block, gallery, t, lang } = useSite();
  const b = block(s);
  const [open, setOpen] = useState<number | null>(null);
  const cur = open !== null ? gallery[open] : null;
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      <Head title={b.title} subtitle={b.subtitle} />
      {gallery.length ? (
        <div className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
          {gallery.map((m, i) => (
            <button key={m.id} onClick={() => setOpen(i)} className="mb-3 block w-full overflow-hidden rounded-[18px] sm:mb-4" style={{ boxShadow: 'var(--shadow)' }}>
              <img src={m.url} alt={(lang === 'ru' ? m.alt_ru : m.alt_uz) || ''} loading="lazy" className="w-full transition duration-500 hover:scale-105" />
            </button>
          ))}
        </div>
      ) : <Empty>{t('gallery.empty')}</Empty>}
      {cur && open !== null && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0f171d]/95 p-4" onClick={() => setOpen(null)}>
          <img src={cur.url} alt="" className="max-h-[88vh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          <button className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Yopish"><X /></button>
          {gallery.length > 1 && <>
            <button onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + gallery.length) % gallery.length); }} className="absolute left-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Oldingi"><ChevronLeft /></button>
            <button onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % gallery.length); }} className="absolute right-3 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Keyingi"><ChevronRight /></button>
          </>}
        </div>
      )}
    </section>
  );
}

export function ContactSection({ s }: { s: Section }) {
  const { block, settings, lang, t } = useSite();
  const b = block(s);
  const address = lang === 'ru' ? settings.address_ru : settings.address_uz;
  const hasBranches = settings.branches.some((x) => x.name_uz || x.address_uz);
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
      {hasBranches && (
        <div className="mb-12">
          <Head title={t('branch.title')} />
          <Branches map={s.content.show_map !== false} />
        </div>
      )}
      <div className="grid gap-8 md:grid-cols-5">
        <div className="md:col-span-2">
          <Head title={b.title} subtitle={b.subtitle} />
          <div className="n-card divide-y divide-[color:var(--line)] px-5">
            {settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="flex items-center gap-3 py-4 text-lg font-bold hover:text-[color:var(--acc)]"><Phone size={19} className="n-acc" />{p}</a>)}
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-4 font-semibold hover:text-[color:var(--acc)]"><Send size={19} className="n-acc" />{t('btn.telegram')}</a>}
            {address && !hasBranches && <div className="flex items-start gap-3 py-4 text-[color:var(--ink2)]"><MapPin size={19} className="n-acc mt-0.5 shrink-0" />{address}</div>}
          </div>
          {s.content.show_map !== false && settings.map_embed && !hasBranches && (
            <iframe title="map" src={settings.map_embed} loading="lazy" className="mt-6 h-64 w-full rounded-[22px]" style={{ boxShadow: 'var(--shadow)' }} referrerPolicy="no-referrer-when-downgrade" />
          )}
        </div>
        <div id="order" className="md:col-span-3"><OrderForm /></div>
      </div>
    </section>
  );
}

export function CustomSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20">
      <div className={cls('grid items-center gap-10', hasImg && 'md:grid-cols-2')}>
        <div>
          <Head title={b.title} subtitle={b.subtitle} />
          {b.body && <div className="n-muted -mt-2 whitespace-pre-line leading-relaxed">{b.body}</div>}
          {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold mt-8">{b.btn1}</SmartLink>}
        </div>
        {hasImg && <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="w-full rounded-[24px] object-cover" />}
      </div>
    </section>
  );
}

export function RenderSection({ s }: { s: Section }) {
  switch (s.type) {
    case 'hero': return <HeroSection s={s} />;
    case 'products': return <ProductsSection s={s} />;
    case 'about': return <AboutSection s={s} />;
    case 'process': return <ProcessSection s={s} />;
    case 'gallery': return <GallerySection s={s} />;
    case 'contact': return <ContactSection s={s} />;
    default: return <CustomSection s={s} />;
  }
}
