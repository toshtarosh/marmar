import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Phone, Send, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref, telegramHref } from '../lib/format';
import type { Section } from '../lib/types';
import ProductCard from './ProductCard';
import OrderForm from './OrderForm';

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
    <div className={cls('mb-10 md:mb-14', center && 'text-center')}>
      <div className={cls('gold-line mb-5', center && 'mx-auto bg-gradient-to-r from-transparent via-gold-500 to-transparent')} />
      {title && <h2 className="section-title">{title}</h2>}
      {subtitle && <p className={cls('mt-4 max-w-2xl text-base text-white/60 md:text-lg', center && 'mx-auto')}>{subtitle}</p>}
    </div>
  );
}

export function HeroSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="relative isolate flex min-h-[86vh] items-end overflow-hidden md:min-h-[92vh] md:items-center">
      {hasImg
        ? <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        : <div className="grain absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_70%_20%,#2b2b2f_0%,#0b0b0c_60%)]" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-granite-950 via-granite-950/60 to-granite-950/20 md:bg-gradient-to-r md:from-granite-950 md:via-granite-950/70 md:to-transparent" />
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-24 sm:px-6 md:pb-0">
        <div className="max-w-2xl">
          <div className="gold-line mb-6 w-24" />
          {b.title && <h1 className="font-display text-[2.6rem] font-semibold leading-[1.05] text-white sm:text-6xl md:text-7xl">{b.title}</h1>}
          {b.subtitle && <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{b.subtitle}</p>}
          <div className="mt-9 flex flex-wrap gap-3">
            {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold">{b.btn1}<ArrowRight size={16} /></SmartLink>}
            {b.btn2 && <SmartLink to={c.btn2_link || '/katalog'} className="btn-ghost">{b.btn2}</SmartLink>}
          </div>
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
      <Head title={b.title} subtitle={b.subtitle} />
      {categories.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button onClick={() => setCat('')} className={cls('shrink-0 rounded-full border px-4 py-2 text-sm transition', !cat ? 'border-gold-500 bg-gold-500 text-granite-950' : 'border-white/10 text-white/70 hover:border-white/30')}>{t('catalog.all')}</button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cls('shrink-0 rounded-full border px-4 py-2 text-sm transition', cat === c.id ? 'border-gold-500 bg-gold-500 text-granite-950' : 'border-white/10 text-white/70 hover:border-white/30')}>{loc(c, 'name')}</button>
          ))}
        </div>
      )}
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="rounded-2xl border border-white/5 p-10 text-center text-white/50">{t('catalog.empty')}</p>}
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
    <section id={s.key} className="border-y border-white/5 bg-granite-900">
      <div className={cls('mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 md:py-28', hasImg && 'md:grid-cols-2 md:gap-16')}>
        {hasImg && (
          <div className="relative">
            <div className="absolute -inset-3 rounded-3xl border border-gold-500/20" />
            <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="relative aspect-[4/5] w-full rounded-2xl object-cover" />
          </div>
        )}
        <div>
          <Head title={b.title} />
          {b.body && <div className="-mt-4 whitespace-pre-line text-base leading-relaxed text-white/70 md:text-lg">{b.body}</div>}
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
      <Head title={b.title} subtitle={b.subtitle} center />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((st, i) => (
          <div key={i} className="relative rounded-2xl border border-white/5 bg-granite-900 p-6">
            <div className="font-display text-5xl font-semibold text-gold-500/30">{String(i + 1).padStart(2, '0')}</div>
            <h3 className="mt-3 text-lg font-semibold text-white">{st.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/60">{st.d}</p>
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
      <Head title={b.title} subtitle={b.subtitle} />
      {gallery.length ? (
        <div className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
          {gallery.map((m, i) => (
            <button key={m.id} onClick={() => setOpen(i)} className="mb-3 block w-full overflow-hidden rounded-xl sm:mb-4">
              <img src={m.url} alt={(lang === 'ru' ? m.alt_ru : m.alt_uz) || ''} loading="lazy" className="w-full transition duration-500 hover:scale-105" />
            </button>
          ))}
        </div>
      ) : <p className="rounded-2xl border border-white/5 p-10 text-center text-white/50">{t('gallery.empty')}</p>}
      {cur && open !== null && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 p-4" onClick={() => setOpen(null)}>
          <img src={cur.url} alt="" className="max-h-[88vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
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
  return (
    <section id={s.key} className="border-t border-white/5 bg-gradient-to-b from-granite-900 to-granite-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-5 md:py-28">
        <div className="md:col-span-2">
          <Head title={b.title} subtitle={b.subtitle} />
          <div className="space-y-3">
            {settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="flex items-center gap-3 text-lg font-semibold text-white hover:text-gold-300"><Phone size={18} className="text-gold-400" />{p}</a>)}
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/80 hover:text-gold-300"><Send size={18} className="text-gold-400" />{t('btn.telegram')}</a>}
            {address && <div className="flex items-start gap-3 text-white/70"><MapPin size={18} className="mt-0.5 shrink-0 text-gold-400" />{address}</div>}
          </div>
          {s.content.show_map !== false && settings.map_embed && (
            <iframe title="map" src={settings.map_embed} loading="lazy" className="mt-8 h-64 w-full rounded-2xl border border-white/10 grayscale" referrerPolicy="no-referrer-when-downgrade" />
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-24">
      <div className={cls('grid items-center gap-10', hasImg && 'md:grid-cols-2')}>
        <div>
          <Head title={b.title} subtitle={b.subtitle} />
          {b.body && <div className="-mt-4 whitespace-pre-line leading-relaxed text-white/70">{b.body}</div>}
          {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold mt-8">{b.btn1}</SmartLink>}
        </div>
        {hasImg && <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="w-full rounded-2xl object-cover" />}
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
