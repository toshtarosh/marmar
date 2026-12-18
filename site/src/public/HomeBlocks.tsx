// Bosh sahifa bloklari (4-bosqich): hero va 12 bo'lim.
// Matnlar: bo'lim sarlavhalari — admin "Kontent" (site_sections), qolgan qisqa matnlar — admin "Matnlar" (src/lib/texts.ts).
// Hech bir blokda uydirma ma'lumot yo'q: shartlar sayt sahifalaridagi real ma'lumotdan, bo'sh ro'yxatli bloklar umuman chiqmaydi.
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Navigation, Phone, Send } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref, telegramHref } from '../lib/format';
import { Img } from '../lib/img';
import { Md, faqItems, plainText } from '../lib/md';
import type { Section, SitePage } from '../lib/types';
import { hasCoords, mapHref, yandexEmbed, yandexRoute } from '../features/branchMap';
import { ReviewsBlock } from '../features/Reviews';
import ProductCard from './ProductCard';
import PortfolioCard from './PortfolioCard';
import OrderForm from './OrderForm';
import { GallerySection, HeroArt, SmartLink } from './sections';
import { REGION_SLUGS } from './InfoPages';

type P = { s?: Section; stone?: boolean };

function Sec({ id, stone, className, children }: { id?: string; stone?: boolean; className?: string; children: ReactNode }) {
  return <section id={id} className={cls('m-sec', stone && 'm-stone', className)}><div className="m-wrap">{children}</div></section>;
}

function Head({ eyebrow, title, lead, more }: { eyebrow?: string; title?: string; lead?: string; more?: { to: string; label: string } }) {
  return (
    <div className="m-head">
      <div>
        {eyebrow && <div className="m-eyebrow">{eyebrow}</div>}
        {title && <h2 className="m-h2">{title}</h2>}
        {lead && <p className="m-lead">{lead}</p>}
      </div>
      {more && <Link to={more.to} className="m-more">{more.label} →</Link>}
    </div>
  );
}

const ruPlural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many;
};

/* ---------------- HERO ---------------- */
export function HomeHero({ s }: { s: Section }) {
  const { block, t, settings, lang } = useSite();
  const b = block(s);
  const c = s.content;
  const img = c.image || c.image_mobile || '';
  const nBr = settings.branches.filter((x) => x.name_uz || x.address_uz).length;
  const hours = lang === 'ru' ? settings.hours_ru : settings.hours_uz;
  return (
    <section id={s.key} className="m-dark m-hero">
      <div className="m-wrap m-hero-in">
        <div>
          <div className="m-eyebrow">{t('home.eyebrow')}</div>
          {b.title && <h1>{b.title}</h1>}
          {b.tagline && <p className="m-tagline">{b.tagline}</p>}
          {b.subtitle && <p className="m-desc">{b.subtitle}</p>}
          <div className="m-cta">
            {b.btn1 && <SmartLink to={c.btn1_link || '/katalog'} className="m-btn m-btn-light">{b.btn1}<ArrowRight size={16} /></SmartLink>}
            {b.btn2 && <SmartLink to={c.btn2_link || '/kalkulyator'} className="m-btn m-btn-line">{b.btn2}</SmartLink>}
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="m-btn m-btn-gold"><Send size={16} />{t('home.tg')}</a>}
          </div>
          <div className="m-facts">
            <span>{t('home.fact.workshop')}</span>
            {nBr > 0 && <span>{lang === 'ru' ? `${nBr} ${ruPlural(nBr, 'филиал', 'филиала', 'филиалов')}` : `${nBr} ta filial`}</span>}
            {hours && <span>{t('home.fact.daily')} {hours}</span>}
          </div>
        </div>
        {/* real ish fotosi (admin: Kontent → Bosh rasm). Bo'lmasa — chizma (faqat kompyuterda) */}
        <div className={cls('m-hero-art', img && 'photo')}>
          {img
            ? <picture>
                {c.image_mobile && c.image && <source media="(max-width: 767px)" srcSet={c.image_mobile} />}
                <Img src={img} sizes="(min-width: 900px) 560px, 92vw" alt={b.title || ''} priority />
              </picture>
            : <HeroArt />}
        </div>
      </div>
    </section>
  );
}

/* ---------------- 1. KATALOG ---------------- */
export function HomeProducts({ s, stone }: P & { s: Section }) {
  const { block, products, categories, t, loc } = useSite();
  const b = block(s);
  const [cat, setCat] = useState('');
  // faqat mahsuloti bor toifalar (bo'sh toifa tugmasi bo'sh ro'yxat ochmasin)
  const cats = categories.filter((c) => products.some((p) => p.category_id === c.id));
  const featured = products.filter((p) => p.featured);
  const list = (cat ? products.filter((p) => p.category_id === cat) : (featured.length ? featured : products)).slice(0, 8);
  return (
    <Sec id={s.key} stone={stone}>
      <Head eyebrow={b.subtitle ? b.title : undefined} title={b.subtitle || b.title} lead={t('home.cat.note')}
        more={products.length ? { to: '/katalog', label: t('btn.all_products') } : undefined} />
      {cats.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button onClick={() => setCat('')} className={cls('n-chip', !cat && 'on')}>{t('catalog.all')}</button>
          {cats.map((c) => <button key={c.id} onClick={() => setCat(c.id)} className={cls('n-chip', cat === c.id && 'on')}>{loc(c, 'name')}</button>)}
        </div>
      )}
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="m-card m-note text-center">{t('catalog.empty')}</p>}
    </Sec>
  );
}

/* ---------------- 2. XIZMATLAR ---------------- */
const ICONS: Record<string, ReactNode> = {
  svc1: <path d="M7 21V9a5 5 0 0 1 10 0v12M5 21h14" />,
  svc2: <><circle cx="12" cy="9" r="4" /><path d="M5 21c1-4 4-6 7-6s6 2 7 6" /></>,
  svc3: <path d="M3 21h18M6 21V11h12v10M9 11V7h6v4" />,
  svc4: <><rect x="3" y="9" width="18" height="6" rx="1" /><path d="M3 15v3M21 15v3" /></>,
};
export function HomeServices({ stone }: P) {
  const { t, settings, pages } = useSite();
  const has = (slug: string) => pages.some((p) => p.slug === slug && p.kind !== 'article');
  const items = [
    { k: 'svc1', to: '/katalog' },
    { k: 'svc2', to: has('portret') ? '/portret' : has('xizmatlar') ? '/xizmatlar' : '/katalog' },
    { k: 'svc3', to: has('xizmatlar') ? '/xizmatlar' : '/buyurtma' },
    settings.sill.enabled && { k: 'svc4', to: '/padakolnik' },
  ].filter(Boolean) as { k: string; to: string }[];
  return (
    <Sec stone={stone}>
      <Head eyebrow={t('home.svc.eyebrow')} title={t('home.svc.title')} lead={t('home.svc.sub')}
        more={has('xizmatlar') ? { to: '/xizmatlar', label: t('home.svc.more') } : undefined} />
      <div className={cls('m-grid', items.length > 3 ? 'c4' : 'c3')}>
        {items.map((it) => (
          <Link key={it.k} to={it.to} className="m-card">
            <span className="m-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[it.k]}</svg></span>
            <h3>{t(`home.${it.k}.t`)}</h3>
            <p>{t(`home.${it.k}.d`)}</p>
          </Link>
        ))}
      </div>
    </Sec>
  );
}

/* ---------------- 3. NIMA UCHUN MARMAR ---------------- */
export function HomeWhy({ stone, about }: P & { about?: Section }) {
  const { t, block } = useSite();
  const lead = about ? block(about).body : '';
  return (
    <Sec id="about" stone={stone}>
      <Head eyebrow={t('home.why.eyebrow')} title={t('home.why.title')} lead={lead} />
      <div className="m-why">
        {[1, 2, 3, 4, 5, 6].map((i) => t(`home.why${i}.t`) && (
          <div key={i}>
            <div className="num">{String(i).padStart(2, '0')}</div>
            <h3>{t(`home.why${i}.t`)}</h3>
            <p>{t(`home.why${i}.d`)}</p>
          </div>
        ))}
      </div>
    </Sec>
  );
}

/* ---------------- 4. PORTFOLIO ---------------- */
export function HomePortfolio({ s, stone }: P & { s: Section }) {
  const { block, portfolio, gallery, t } = useSite();
  const b = block(s);
  if (!portfolio.length) {
    // portfolio hali to'ldirilmagan, lekin galereyada rasm bor — eski galereya ko'rinishi
    return gallery.length ? <div className={cls(stone && 'm-stone')}><GallerySection s={s} /></div> : null;
  }
  return (
    <Sec id={s.key} stone={stone}>
      <Head eyebrow={t('home.pf.eyebrow')} title={b.title} lead={b.subtitle}
        more={{ to: '/portfolio', label: t('home.pf.more') }} />
      <div className="m-grid c3">{portfolio.slice(0, 3).map((it) => <PortfolioCard key={it.id} it={it} />)}</div>
    </Sec>
  );
}

/* ---------------- 5. KALKULYATOR ---------------- */
export function HomeCalc({ stone }: P) {
  const { t, settings } = useSite();
  return (
    <Sec stone={stone}>
      <div className="m-dark m-calc">
        <div>
          <div className="m-eyebrow">{t('home.calc.eyebrow')}</div>
          <h2 className="m-h2">{t('home.calc.title')}</h2>
          <p className="m-lead">{t('home.calc.sub')}</p>
        </div>
        <div>
          <ul>{['li1', 'li2', 'li3'].map((k) => <li key={k}>{t(`home.calc.${k}`)}</li>)}</ul>
          <div className="m-cta !mt-6">
            {settings.calc.enabled && <Link to="/kalkulyator" className="m-btn m-btn-light">{t('home.calc.btn')}<ArrowRight size={16} /></Link>}
            <Link to="/konstruktor" className="m-btn m-btn-line">{t('home.calc.con')}</Link>
          </div>
        </div>
      </div>
    </Sec>
  );
}

/* ---------------- 6. BUYURTMA BOSQICHLARI ---------------- */
export function HomeSteps({ s, stone }: P & { s: Section }) {
  const { block, t } = useSite();
  const b = block(s);
  const steps = b.steps || [];
  return (
    <Sec id={s.key} stone={stone}>
      <Head eyebrow={t('home.steps.eyebrow')} title={b.title} lead={b.subtitle} />
      {steps.length > 0 && (
        <ol className="m-steps">
          {steps.map((st, i) => <li key={i} className="m-card m-step"><h3>{st.t}</h3><p>{st.d}</p></li>)}
        </ol>
      )}
      <div className="m-terms">
        {[1, 2, 3].map((i) => t(`home.term${i}.b`) && <div key={i} className="m-term"><b>{t(`home.term${i}.b`)}</b><span>{t(`home.term${i}.s`)}</span></div>)}
      </div>
    </Sec>
  );
}

/* ---------------- 7. MASOFAVIY BUYURTMA ---------------- */
export function HomeRemote({ stone }: P) {
  const { t, settings, pages } = useSite();
  const more = pages.some((p) => p.slug === 'uzoqdan-buyurtma');
  return (
    <Sec stone={stone}>
      <div className="m-two">
        <div>
          <div className="m-eyebrow">{t('home.remote.eyebrow')}</div>
          <h2 className="m-h2">{t('home.remote.title')}</h2>
          <p className="m-lead">{t('home.remote.sub')}</p>
          <div className="m-cta">
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="btn-gold"><Send size={16} />{t('btn.telegram')}</a>}
            {more && <Link to="/uzoqdan-buyurtma" className="btn-ghost">{t('home.remote.more')}</Link>}
          </div>
        </div>
        <ol className="m-tl">
          {[1, 2, 3, 4].map((i) => <li key={i}><b>{t(`home.remote${i}.t`)}</b><span>{t(`home.remote${i}.d`)}</span></li>)}
        </ol>
      </div>
    </Sec>
  );
}

/* ---------------- 8. MIJOZLAR FIKRLARI (faqat real sharh bo'lsa) ---------------- */
export function HomeReviews({ stone }: P) {
  const { t } = useSite();
  return (
    <Sec stone={stone}>
      <div className="m-eyebrow mb-1">{t('home.rev.eyebrow')}</div>
      <ReviewsBlock limit={3} />
    </Sec>
  );
}

/* ---------------- 9. FOYDALI MAQOLALAR ---------------- */
export function HomeArticles({ stone, list }: P & { list: SitePage[] }) {
  const { t, loc } = useSite();
  return (
    <Sec stone={stone}>
      <Head eyebrow={t('home.art.eyebrow')} title={t('home.art.title')} more={{ to: '/maqolalar', label: t('home.art.more') }} />
      <div className="m-grid c3">
        {list.map((a) => (
          <Link key={a.id} to={`/maqolalar/${encodeURIComponent(a.slug)}`} className="m-card m-art">
            <div className="band" />
            <div className="in">
              <h3>{loc(a, 'title')}</h3>
              <p>{loc(a, 'desc') || plainText(loc(a, 'body'), 130)}</p>
            </div>
          </Link>
        ))}
      </div>
    </Sec>
  );
}

/* ---------------- 10. SAVOLLAR ---------------- */
export function HomeFaq({ stone, page }: P & { page: SitePage }) {
  const { t, loc } = useSite();
  const items = faqItems(loc(page, 'body')).slice(0, 5);
  return (
    <Sec stone={stone}>
      <div className="m-two">
        <Head eyebrow={t('home.faq.eyebrow')} title={loc(page, 'title')} more={{ to: `/${page.slug}`, label: t('home.faq.more') }} />
        <div>
          {items.map((x, i) => (
            <details key={i} className="m-faq">
              <summary>{x.q}</summary>
              <Md text={x.a} className="ans [&>p:first-child]:mt-0" />
            </details>
          ))}
        </div>
      </div>
    </Sec>
  );
}

/* ---------------- 11. FILIALLAR VA ALOQA ---------------- */
export function HomeBranches({ s, stone, regions }: P & { regions?: boolean }) {
  const { t, settings, lang, pages, loc } = useSite();
  // filial id'si hududiy sahifa slug'i bilan bir xil bo'lsa (dostlik, jizzax) va sahifa bazada bo'lsa — havola (faqat /aloqa'da)
  const regionPage = (id: string) => (regions && (REGION_SLUGS as readonly string[]).includes(id) ? pages.find((p) => p.slug === id && p.kind !== 'article') : undefined);
  const [map, setMap] = useState('');
  const list = settings.branches.filter((b) => b.name_uz || b.address_uz);
  const hours = lang === 'ru' ? settings.hours_ru : settings.hours_uz;
  const L = (v: string, ru: string) => (lang === 'ru' ? ru || v : v);
  const address = lang === 'ru' ? settings.address_ru : settings.address_uz;
  const showMap = s?.content.show_map !== false;
  const cur = list.find((b) => b.id === map);
  return (
    <Sec id="contact" stone={stone}>
      <Head eyebrow={t('home.br.eyebrow')} title={t('home.br.title')} lead={hours ? `${t('home.fact.daily')} ${hours}` : undefined} />
      {list.length ? (
        <div className={cls('m-grid', list.length > 1 && 'c2')}>
          {list.map((b) => {
            const phone = b.phone || settings.phones[0] || '';
            const route = hasCoords(b) ? yandexRoute(b) : mapHref(b, lang);
            const bh = L(b.hours_uz, b.hours_ru);
            return (
              <div key={b.id} className="m-card">
                <h3>{L(b.name_uz, b.name_ru)}</h3>
                {b.address_uz && <div className="m-line"><MapPin size={16} />{L(b.address_uz, b.address_ru)}</div>}
                {phone && <div className="m-line"><Phone size={16} /><a href={phoneHref(phone)} className="font-bold text-[color:var(--ink)]">{phone}</a></div>}
                {bh && <div className="m-line"><Clock size={16} /><span className="whitespace-pre-line">{bh}</span></div>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {phone && <a href={phoneHref(phone)} className="btn-gold !min-h-[44px] !px-4 !py-2 text-[14px]"><Phone size={15} />{t('home.br.call')}</a>}
                  {route && <a href={route} target="_blank" rel="noopener noreferrer" className="btn-ghost !min-h-[44px] !px-4 !py-2 text-[14px]"><Navigation size={15} />{t('branch.route')}</a>}
                  {showMap && hasCoords(b) && map !== b.id && <button type="button" onClick={() => setMap(b.id)} className="btn-ghost !min-h-[44px] !px-4 !py-2 text-[14px]"><MapPin size={15} />{t('home.br.map')}</button>}
                </div>
                {regionPage(b.id) && <Link to={`/${b.id}`} className="n-acc mt-4 inline-flex min-h-[44px] items-center gap-1.5 font-semibold hover:underline">{loc(regionPage(b.id)!, 'title')} <ArrowRight size={15} /></Link>}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="m-card">
          {settings.phones.map((p) => <div key={p} className="m-line"><Phone size={16} /><a href={phoneHref(p)} className="font-bold text-[color:var(--ink)]">{p}</a></div>)}
          {address && <div className="m-line"><MapPin size={16} />{address}</div>}
        </div>
      )}
      {/* xarita faqat bosilganda yuklanadi (sahifa tezligi uchun) */}
      {cur && <iframe title={L(cur.name_uz, cur.name_ru)} src={yandexEmbed(cur)} loading="lazy" className="mt-4 block h-72 w-full rounded-[16px] border-0" referrerPolicy="no-referrer-when-downgrade" />}
    </Sec>
  );
}

/* ---------------- 12. YAKUNIY BUYURTMA CHAQIRIG'I (ariza formasi bilan) ---------------- */
export function HomeFinal({ s }: P) {
  const { t, block, settings } = useSite();
  const b = block(s);
  const phone = settings.phones[0];
  return (
    <section id="order" className="m-dark m-sec">
      <div className="m-wrap m-two">
        <div>
          <div className="m-eyebrow">{t('home.cta.eyebrow')}</div>
          <h2 className="m-h2">{b.title || t('order.title')}</h2>
          <p className="m-lead">{b.subtitle || t('order.subtitle')}</p>
          <div className="m-cta">
            {phone && <a href={phoneHref(phone)} className="m-btn m-btn-light"><Phone size={16} />{phone}</a>}
            {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="m-btn m-btn-line"><Send size={16} />Telegram: {settings.telegram}</a>}
          </div>
        </div>
        <OrderForm />
      </div>
    </section>
  );
}
