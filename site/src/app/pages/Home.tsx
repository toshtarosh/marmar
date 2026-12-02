import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Flag, MapPin, Phone, Quote, Send, Sparkles } from 'lucide-react';
import { useSite } from '../../lib/site';
import { phoneHref, telegramHref } from '../../lib/format';
import type { Section, StatItem, TimelineItem } from '../../lib/types';
import { Counter, Eyebrow, Placeholder, ProductTile, Reveal, SectionHead } from '../ui';
import { useSince } from '../AppShell';

function SmartLink({ to, className, children }: { to?: string; className: string; children: ReactNode }) {
  if (!to) return null;
  if (/^(https?:|tel:)/.test(to)) return <a href={to} className={className}>{children}</a>;
  return <Link to={to.startsWith('#') ? '/ariza' : to} className={className}>{children}</Link>;
}

function Hero({ s }: { s: Section }) {
  const { block, t, gallery } = useSite();
  const { since } = useSince();
  const b = block(s);
  const img = s.content.image_mobile || s.content.image || gallery[0]?.url;
  return (
    <section className="px-4 pt-4">
      <div className="relative overflow-hidden rounded-[32px] shadow-soft ring-1 ring-marble-200">
        <div className="relative aspect-[4/5]">
          {img ? <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Placeholder className="absolute inset-0 !pb-24" label={String(new Date().getFullYear() - since)} />}
          <div className="absolute inset-0 bg-gradient-to-t from-marble-50 via-marble-50/30 to-transparent" />
          <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-jade-700 shadow-soft backdrop-blur">
            <Sparkles size={13} className="text-gold-500" />{since} {t('app.since')}
          </div>
        </div>
        <div className="marble-card relative -mt-28 px-5 pb-6 pt-2">
          <h1 className="animate-fade-up font-display text-[40px] font-semibold leading-[1.02] text-ink-900">{b.title}</h1>
          {b.subtitle && <p className="mt-3 animate-fade-up text-[15px] leading-relaxed text-ink-600" style={{ animationDelay: '120ms' }}>{b.subtitle}</p>}
          <div className="mt-6 flex animate-fade-up gap-2.5" style={{ animationDelay: '220ms' }}>
            {b.btn1 && <SmartLink to={s.content.btn1_link || '/ariza'} className="ap-btn-gold flex-[1.2] whitespace-nowrap !px-3">{b.btn1}</SmartLink>}
            {b.btn2 && <SmartLink to={s.content.btn2_link || '/ishlar'} className="ap-btn-ghost flex-1 whitespace-nowrap !px-3">{b.btn2}</SmartLink>}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stats({ s }: { s: Section }) {
  const { block, lang } = useSite();
  const items = (s.content.items || []) as StatItem[];
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <SectionHead s={s} />
      <div className="no-scrollbar snap-x-mand flex gap-3 overflow-x-auto px-5 pb-2">
        {items.map((it, i) => (
          <Reveal key={i} delay={i * 90} className="snap-start-al shrink-0">
            <div className="ap-card marble-card w-[42vw] max-w-[180px] p-4">
              <div className="gold-text font-display text-[46px] font-bold leading-none tabular-nums"><Counter value={it.value} />{it.suffix}</div>
              <div className="mt-2 text-[13px] font-semibold leading-snug text-ink-600">{lang === 'ru' ? it.ru || it.uz : it.uz}</div>
            </div>
          </Reveal>
        ))}
      </div>
      {block(s).subtitle && <p className="px-5 text-[13px] text-ink-500">{block(s).subtitle}</p>}
    </section>
  );
}

function Story({ s }: { s: Section }) {
  const { block } = useSite();
  const b = block(s);
  return (
    <section className="mt-12 px-4">
      <Reveal>
        <div className="ap-card marble-card overflow-hidden">
          {s.content.image && <img src={s.content.image} alt="" className="aspect-[16/10] w-full object-cover" />}
          <div className="p-6">
            <Eyebrow>MARMAR</Eyebrow>
            <h2 className="mt-2 font-display text-[32px] font-semibold leading-tight text-ink-900">{b.title}</h2>
            {b.body && <p className="mt-3 whitespace-pre-line text-[15px] leading-[1.7] text-ink-600">{b.body}</p>}
            {b.quote && (
              <figure className="mt-6 rounded-[20px] bg-jade-50 p-5 ring-1 ring-jade-100">
                <Quote size={22} className="text-jade-500" />
                <blockquote className="mt-2 font-display text-[21px] italic leading-snug text-jade-900">{b.quote}</blockquote>
                {b.quote_author && <figcaption className="mt-3 text-[12px] font-bold uppercase tracking-[0.18em] text-jade-700">— {b.quote_author}</figcaption>}
              </figure>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function kindMeta(kind: TimelineItem['kind']) {
  if (kind === 'trial') return { icon: Flag, ring: 'ring-amber-200', dot: 'bg-gradient-to-br from-amber-300 to-amber-600', key: 'app.trial' };
  if (kind === 'award') return { icon: Award, ring: 'ring-gold-300', dot: 'gold-grad', key: 'app.award' };
  return { icon: Sparkles, ring: 'ring-jade-100', dot: 'jade-grad', key: 'app.milestone' };
}

function TimelinePreview({ s }: { s: Section }) {
  const { t, lang } = useSite();
  const items = ((s.content.items || []) as TimelineItem[]).slice().sort((a, b) => Number(b.year) - Number(a.year)).slice(0, 3);
  if (!items.length) return null;
  return (
    <section className="mt-12">
      <SectionHead s={s} to="/tarix" toLabel={t('app.tab.story')} />
      <div className="relative mx-5 pl-7">
        <div className="absolute bottom-2 left-[9px] top-2 w-[2px] origin-top animate-grow-y rounded bg-gradient-to-b from-gold-500 via-jade-500 to-gold-300" />
        {items.map((it, i) => {
          const k = kindMeta(it.kind);
          const tx = (lang === 'ru' ? it.ru : it.uz) || it.uz || { t: '', d: '' };
          return (
            <Reveal key={i} delay={i * 120} className="relative mb-4">
              <span className={`absolute -left-7 top-4 grid h-5 w-5 place-items-center rounded-full ${k.dot} ring-4 ring-marble-50`} />
              <div className="ap-card bg-white p-4">
                <div className="gold-text font-display text-[28px] font-bold leading-none">{it.year}</div>
                <div className="mt-1.5 font-semibold text-ink-900">{tx.t}</div>
                {tx.d && <div className="mt-1 text-[13px] leading-relaxed text-ink-500">{tx.d}</div>}
              </div>
            </Reveal>
          );
        })}
        <Link to="/tarix" className="ml-[-4px] inline-flex items-center gap-1.5 text-[14px] font-bold text-jade-700">{t('app.read_story')}<ArrowRight size={15} /></Link>
      </div>
    </section>
  );
}

function Products({ s }: { s: Section }) {
  const { products } = useSite();
  const featured = products.filter((p) => p.featured);
  const list = (featured.length ? featured : products).slice(0, 10);
  if (!list.length) return null;
  return (
    <section className="mt-12">
      <SectionHead s={s} to="/katalog" />
      <div className="no-scrollbar snap-x-mand flex gap-3 overflow-x-auto px-5 pb-3">
        {list.map((p) => <ProductTile key={p.id} p={p} wide />)}
      </div>
    </section>
  );
}

function GalleryPreview({ s }: { s: Section }) {
  const { gallery } = useSite();
  if (!gallery.length) return null;
  const g = gallery.slice(0, 5);
  return (
    <section className="mt-12">
      <SectionHead s={s} to="/ishlar" />
      <div className="grid grid-cols-2 gap-2.5 px-5">
        {g.map((m, i) => (
          <Reveal key={m.id} delay={i * 70} className={i === 0 ? 'col-span-2' : ''}>
            <Link to="/ishlar" className="block overflow-hidden rounded-[22px] shadow-soft ring-1 ring-marble-200">
              <img src={m.url} alt="" loading="lazy" className={i === 0 ? 'aspect-[16/10] w-full object-cover' : 'aspect-square w-full object-cover'} />
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function ContactCard({ s }: { s?: Section }) {
  const { block, settings, lang, t } = useSite();
  const b = block(s);
  const address = lang === 'ru' ? settings.address_ru : settings.address_uz;
  const hours = lang === 'ru' ? settings.hours_ru : settings.hours_uz;
  return (
    <section className="mt-12 px-4">
      <Reveal>
        <div className="jade-grad relative overflow-hidden rounded-[30px] p-6 text-white shadow-jade">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-400/25 blur-2xl" />
          <div className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold-300">{t('app.contacts')}</div>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight">{b.title || t('order.title')}</h2>
          {b.subtitle && <p className="mt-2 text-[14px] leading-relaxed text-white/80">{b.subtitle}</p>}
          <div className="mt-5 space-y-2.5">
            {settings.phones.map((p) => (
              <a key={p} href={phoneHref(p)} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-[16px] font-bold ring-1 ring-white/15 backdrop-blur"><Phone size={18} className="text-gold-300" />{p}</a>
            ))}
            {settings.telegram && (
              <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 text-[15px] font-semibold ring-1 ring-white/15"><Send size={18} className="text-gold-300" />{t('btn.telegram')}</a>
            )}
            {address && (
              <a href={settings.map_link || undefined} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 px-1 pt-1 text-[14px] text-white/85"><MapPin size={18} className="mt-0.5 shrink-0 text-gold-300" />{address}</a>
            )}
            {hours && <div className="whitespace-pre-line px-1 text-[13px] text-white/70">{t('footer.hours')}: {hours}</div>}
          </div>
          <Link to="/ariza" className="ap-btn-gold mt-6 w-full">{t('nav.order')}<ArrowRight size={17} /></Link>
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const { sections, settings } = useSite();
  const { since } = useSince();
  return (
    <>
      {sections.map((s) => {
        switch (s.type) {
          case 'hero': return <Hero key={s.id} s={s} />;
          case 'stats': return <Stats key={s.id} s={s} />;
          case 'story': return <Story key={s.id} s={s} />;
          case 'timeline': return <TimelinePreview key={s.id} s={s} />;
          case 'products': return <Products key={s.id} s={s} />;
          case 'gallery': return <GalleryPreview key={s.id} s={s} />;
          case 'contact': return <ContactCard key={s.id} s={s} />;
          default: return null;
        }
      })}
      <footer className="mt-12 px-5 text-center">
        <div className="gold-hair mx-auto w-32" />
        <div className="mt-4 font-display text-[18px] tracking-[0.3em] text-ink-500">{settings.site_name}</div>
        <div className="mt-1 text-[11px] text-ink-400">© {since}–{new Date().getFullYear()}</div>
      </footer>
    </>
  );
}
