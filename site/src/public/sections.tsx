import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Phone, Send, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref, telegramHref } from '../lib/format';
import type { Section } from '../lib/types';
import ProductCard from './ProductCard';
import OrderForm from './OrderForm';
import Branches from '../features/Branches';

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

export function SmartLink({ to, className, children }: { to: string; className: string; children: ReactNode }) {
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

/** Bosh rasm o'rnida chiziladigan ravoq va yodgorlik (ranglar theme.css dagi .ha-* dan: kunduzi naqsh, tunda granit) */
export function HeroArt() {
  return (
    <svg viewBox="0 0 300 290" className="h-full w-auto max-w-full" role="img" aria-label="Ravoq ichida yodgorlik tosh">
      <path className="ha-fill ha-frame" d="M30 290V120Q30 50 150 14Q270 50 270 120v170" strokeWidth="3" />
      <path className="ha-frame2" d="M46 290V124Q46 66 150 32Q254 66 254 124v166" fill="none" strokeWidth="1.5" strokeDasharray="2 5" />
      <path className="ha-star" d="M150 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
      <rect className="ha-base" x="70" y="268" width="160" height="22" rx="3" />
      <path className="ha-stone" d="M92 268V120q0-34 58-34t58 34v148Z" />
      <path className="ha-line" d="M102 258V124q0-26 48-26t48 26v134Z" fill="none" />
      <path className="ha-moon" d="M156 108a8 8 0 1 0 0 13a6.5 6.5 0 1 1 0-13Z" />
      <rect className="ha-ink" x="116" y="136" width="68" height="5" rx="2.5" />
      <rect className="ha-ink" x="124" y="150" width="52" height="4" rx="2" opacity=".7" />
      <rect className="ha-ink" x="130" y="166" width="40" height="3" rx="1.5" opacity=".55" />
      <rect className="ha-ink" x="120" y="182" width="60" height="3" rx="1.5" opacity=".45" />
    </svg>
  );
}

export function HeroSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="mx-auto grid max-w-7xl gap-7 px-4 pt-7 sm:px-6 md:grid-cols-2 md:items-center md:gap-12 md:pt-14">
      <div>
        {b.title && <h1 className="n-serif text-[38px] font-semibold leading-[1.08] text-[color:var(--ink)] sm:text-6xl lg:text-7xl">{b.title}</h1>}
        {b.subtitle && <p className="n-muted mt-4 max-w-xl text-[15.5px] leading-relaxed sm:text-lg">{b.subtitle}</p>}
        <div className="mt-6 flex gap-3">
          {b.btn1 && <SmartLink to={c.btn1_link || '/buyurtma'} className="btn-gold min-w-0 flex-[1.3] whitespace-nowrap !px-4 sm:flex-none sm:!px-7">{b.btn1}<ArrowRight size={16} /></SmartLink>}
          {b.btn2 && <SmartLink to={c.btn2_link || '/katalog'} className="btn-ghost min-w-0 flex-1 whitespace-nowrap !px-4 sm:flex-none sm:!px-7">{b.btn2}</SmartLink>}
        </div>
      </div>
      <div className="ha-box flex h-[300px] items-end justify-center overflow-hidden rounded-[22px] sm:h-[380px] md:h-[460px]">
        {hasImg
          ? <Picture src={c.image} mobile={c.image_mobile} alt={b.title || ''} className="h-full w-full object-cover" />
          : <HeroArt />}
      </div>
    </section>
  );
}

export function ProductsSection({ s }: { s: Section }) {
  const { block, products, categories, t, loc } = useSite();
  const b = block(s);
  const [cat, setCat] = useState('');
  // mahsuloti bor toifalargina (bo'sh toifa tugmasi bo'sh ro'yxat ochmasin)
  const cats = categories.filter((c) => products.some((p) => p.category_id === c.id));
  const featured = products.filter((p) => p.featured);
  const base = cat ? products.filter((p) => p.category_id === cat) : (featured.length ? featured : products);
  const list = base.slice(0, 8);
  return (
    <section id={s.key} className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
        <div>
          {b.title && <h2 className="section-title">{b.title}</h2>}
          {b.subtitle && <p className="n-muted mt-2 text-[15px] md:text-lg">{b.subtitle}</p>}
        </div>
        {products.length > 0 && <Link to="/katalog" className="n-acc shrink-0 whitespace-nowrap pb-1 text-[15px] font-bold">{t('app.see_all')} ›</Link>}
      </div>
      {cats.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button onClick={() => setCat('')} className={cls('n-chip', !cat && 'on')}>{t('catalog.all')}</button>
          {cats.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cls('n-chip', cat === c.id && 'on')}>{loc(c, 'name')}</button>
          ))}
        </div>
      )}
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <Empty>{t('catalog.empty')}</Empty>}
    </section>
  );
}

export function AboutSection({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  const c = s.content;
  const hasImg = Boolean(c.image || c.image_mobile);
  return (
    <section id={s.key} className="px-3 pt-14 md:px-6 md:pt-20">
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
      <Head title={b.title} subtitle={b.subtitle} />
      <div className="-mt-3 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4 md:-mt-6">
        {steps.map((st, i) => (
          <div key={i} className="n-card relative flex flex-col gap-1.5 p-4 sm:p-6">
            <span className="nq-num grid h-8 w-8 place-items-center rounded-full bg-[color:var(--acc)] text-[14px] font-extrabold text-white sm:h-10 sm:w-10 sm:text-base">{i + 1}</span>
            <h3 className="mt-1 text-[15px] font-bold sm:text-lg">{st.t}</h3>
            <p className="n-muted text-[13px] leading-snug sm:text-sm sm:leading-relaxed">{st.d}</p>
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
    <section id={s.key} className="mx-auto max-w-7xl px-4 pt-14 pb-4 sm:px-6 md:pt-20">
      <div className="grid gap-5 md:grid-cols-5 md:gap-8">
        {/* ariza: ko'k (tunda granit) karta ichida */}
        <div id="order" className="nq-cta md:col-span-3">
          {b.title && <h2 className="section-title !text-[28px] md:!text-[38px]">{b.title}</h2>}
          {b.subtitle && <p className="mt-2 text-[15px] leading-relaxed text-[color:var(--ink2)]">{b.subtitle}</p>}
          <div className="mt-4"><OrderForm /></div>
        </div>
        <div className="md:col-span-2">
          <div className="n-card divide-y divide-[color:var(--line)] px-5">
            {settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="flex items-center gap-3 py-4 text-lg font-bold hover:text-[color:var(--acc)]"><Phone size={19} className="n-acc" />{p}</a>)}
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-4 font-semibold hover:text-[color:var(--acc)]"><Send size={19} className="n-acc" />{t('btn.telegram')}</a>}
            {address && !hasBranches && <div className="flex items-start gap-3 py-4 text-[color:var(--ink2)]"><MapPin size={19} className="n-acc mt-0.5 shrink-0" />{address}</div>}
          </div>
          {s.content.show_map !== false && settings.map_embed && !hasBranches && (
            <iframe title="map" src={settings.map_embed} loading="lazy" className="mt-6 h-64 w-full rounded-[22px]" style={{ boxShadow: 'var(--shadow)' }} referrerPolicy="no-referrer-when-downgrade" />
          )}
        </div>
      </div>
      {hasBranches && (
        <div className="mt-12">
          <Head title={t('branch.title')} />
          <Branches map={s.content.show_map !== false} />
        </div>
      )}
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
