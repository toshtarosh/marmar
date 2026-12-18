import { Link, useParams } from 'react-router-dom';
import { ChevronDown, Phone, Send } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref, telegramHref } from '../lib/format';
import { Md, faqItems, plainText } from '../lib/md';
import type { SitePage } from '../lib/types';
import Breadcrumbs from './Breadcrumbs';
import ProductCard from './ProductCard';

/** Doimiy manzilli ma'lumot sahifalari (tartibi menyu va pastki ro'yxat uchun) */
export const INFO_SLUGS = ['xizmatlar', 'uzoqdan-buyurtma', 'shartlar', 'portret', 'tosh-turlari', 'savollar'] as const;
/**
 * Hududiy sahifalar (/jizzax, /jizzax-viloyati, /dostlik): admin "Sahifalar"da shu slug bilan sahifa yaratilsa ochiladi,
 * bo'lmasa — "topilmadi" (statik HTML ham yozilmaydi). Matndan keyin katalogdan mahsulotlar va filiallar chiqadi.
 */
export const REGION_SLUGS = ['jizzax', 'jizzax-viloyati', 'dostlik'] as const;

function useT() {
  const { lang, loc } = useSite();
  return { ru: lang === 'ru', title: (p: SitePage) => loc(p, 'title'), body: (p: SitePage) => loc(p, 'body') };
}

/** Sahifa ostidagi "buyurtma / Telegram / qo'ng'iroq" bloki */
export function Cta() {
  const { settings } = useSite();
  const { ru } = useT();
  const phone = settings.phones[0];
  return (
    <div className="n-card mt-12 flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
      <div className="flex-1">
        <div className="font-display text-xl font-semibold">{ru ? 'Остались вопросы?' : 'Savolingiz bormi?'}</div>
        <p className="n-muted mt-1 text-sm">{ru ? 'Напишите или позвоните — мастер ответит и поможет выбрать.' : 'Yozing yoki qoʻngʻiroq qiling — usta javob beradi va tanlashga yordam beradi.'}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/buyurtma" className="btn-gold">{ru ? 'Оформить заказ' : 'Buyurtma berish'}</Link>
        {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Send size={16} />Telegram</a>}
        {phone && <a href={phoneHref(phone)} className="btn-ghost"><Phone size={16} />{ru ? 'Позвонить' : 'Qoʻngʻiroq'}</a>}
      </div>
    </div>
  );
}

/** Boshqa ma'lumot sahifalariga havolalar */
function More({ except }: { except?: string }) {
  const { pages } = useSite();
  const { title } = useT();
  const list = INFO_SLUGS.map((s) => pages.find((p) => p.slug === s)).filter((p): p is SitePage => !!p && p.slug !== except);
  if (!list.length) return null;
  return (
    <div className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {list.map((p) => <Link key={p.slug} to={`/${p.slug}`} className="n-chip">{title(p)}</Link>)}
    </div>
  );
}

function Missing() {
  const { ru } = useT();
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <p className="n-muted">{ru ? 'Страница не найдена.' : 'Sahifa topilmadi.'}</p>
      <Link to="/" className="btn-gold mt-6 inline-flex">{ru ? 'На главную' : 'Bosh sahifaga'}</Link>
    </div>
  );
}

export function InfoPage({ slug }: { slug: string }) {
  const { pages, ready } = useSite();
  const { title, body } = useT();
  const p = pages.find((x) => x.slug === slug);
  if (!p) return ready ? <Missing /> : null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
      <Breadcrumbs items={[{ label: title(p) }]} />
      <div className="gold-line mb-5" />
      <h1 className="section-title">{title(p)}</h1>
      {p.image && <img src={p.image} alt={title(p)} className="mt-8 w-full rounded-2xl object-cover" loading="lazy" />}
      {p.kind === 'faq' ? <Faq text={body(p)} /> : <Md text={body(p)} className="n-muted mt-6" />}
      {(REGION_SLUGS as readonly string[]).includes(p.slug) && <RegionExtra />}
      <Cta />
      <More except={p.slug} />
    </div>
  );
}

/** Hududiy sahifa qo'shimchasi: katalogdan 4 ta mahsulot va filiallar (bazadagi real ma'lumot) */
function RegionExtra() {
  const { products, settings, t, lang } = useSite();
  const list = [...products].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);
  const br = settings.branches.filter((b) => b.name_uz || b.address_uz);
  const L = (v: string, ru: string) => (lang === 'ru' ? ru || v : v);
  return (
    <>
      {list.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--ink)' }}>{t('nav.catalog')}</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5">{list.map((x) => <ProductCard key={x.id} p={x} />)}</div>
          <Link to="/katalog" className="n-acc mt-4 inline-block font-semibold hover:underline">{t('btn.all_products')} →</Link>
        </div>
      )}
      {br.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-2xl font-semibold" style={{ color: 'var(--ink)' }}>{t('home.br.eyebrow')}</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {br.map((b) => {
              const phone = b.phone || settings.phones[0] || '';
              return (
                <div key={b.id} className="n-card p-5">
                  <div className="font-semibold">{L(b.name_uz, b.name_ru)}</div>
                  {b.address_uz && <div className="n-muted mt-1 text-sm">{L(b.address_uz, b.address_ru)}</div>}
                  {phone && <a href={phoneHref(phone)} className="mt-2 inline-flex items-center gap-2 font-bold"><Phone size={15} />{phone}</a>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

function Faq({ text }: { text: string }) {
  const items = faqItems(text);
  return (
    <div className="mt-8 space-y-3">
      {items.map((it, i) => (
        <details key={i} className="n-card group p-0" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center gap-3 p-5 font-semibold">
            <span className="flex-1">{it.q}</span>
            <ChevronDown size={18} className="n-muted shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <Md text={it.a} className="n-muted -mt-2 px-5 pb-5 text-[15px]" />
        </details>
      ))}
    </div>
  );
}

export function ArticlesPage() {
  const { pages, lang } = useSite();
  const { ru, title, body } = useT();
  const list = pages.filter((p) => p.kind === 'article');
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-16">
      <Breadcrumbs items={[{ label: ru ? 'Полезные статьи' : 'Foydali maqolalar' }]} />
      <div className="gold-line mb-5" />
      <h1 className="section-title">{ru ? 'Полезные статьи' : 'Foydali maqolalar'}</h1>
      {list.length ? (
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {list.map((p) => (
            <Link key={p.slug} to={`/maqolalar/${p.slug}`} className="n-card block overflow-hidden transition hover:-translate-y-0.5">
              {p.image && <img src={p.image} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />}
              <div className="p-5">
                <h2 className="font-semibold leading-snug">{title(p)}</h2>
                <p className="n-muted mt-2 text-sm leading-relaxed">{(lang === 'ru' ? p.desc_ru : p.desc_uz) || plainText(body(p), 140)}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : <p className="n-card n-muted mt-10 p-10 text-center">{ru ? 'Статей пока нет.' : 'Hozircha maqolalar yoʻq.'}</p>}
    </div>
  );
}

/** 2026-12-10T08:06:41Z -> 10.12.2026 */
const dmy = (s?: string) => { const d = String(s || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}.${d.slice(5, 7)}.${d.slice(0, 4)}` : ''; };

/** Maqola muallifi va sanalari (statik HTML va Schema.org Article bilan bir xil).
 *  Muallif — ustaxona ustalari (foydalanuvchi tanlovi; usta ismi berilsa, shu yerga qo'shiladi) */
function ArticleDates({ p, ru }: { p: SitePage; ru: boolean }) {
  const { settings } = useSite();
  const site = settings.site_name || 'MARMAR';
  const author = <>{ru ? 'Автор' : 'Muallif'}: <Link to="/biz-haqimizda" className="hover:underline">{ru ? `мастера ${site}` : `${site} ustalari`}</Link></>;
  if (!dmy(p.created_at)) return <p className="n-muted mt-3 text-sm">{author}</p>;
  const upd = String(p.updated_at || '').slice(0, 10) > String(p.created_at).slice(0, 10);
  return (
    <p className="n-muted mt-3 text-sm">
      {author} · <time dateTime={p.created_at}>{ru ? 'Опубликовано' : 'Eʼlon qilingan'}: {dmy(p.created_at)}</time>
      {upd && <> · <time dateTime={p.updated_at}>{ru ? 'Обновлено' : 'Yangilangan'}: {dmy(p.updated_at)}</time></>}
    </p>
  );
}

export function ArticlePage() {
  const { slug } = useParams();
  const { pages, ready } = useSite();
  const { ru, title, body } = useT();
  const p = pages.find((x) => x.kind === 'article' && x.slug === slug);
  if (!p) return ready ? <Missing /> : null;
  const others = pages.filter((x) => x.kind === 'article' && x.slug !== p.slug).slice(0, 4);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16">
      <Breadcrumbs items={[{ to: '/maqolalar', label: ru ? 'Полезные статьи' : 'Foydali maqolalar' }, { label: title(p) }]} />
      <h1 className="section-title">{title(p)}</h1>
      <ArticleDates p={p} ru={ru} />
      {p.image && <img src={p.image} alt={title(p)} className="mt-8 w-full rounded-2xl object-cover" loading="lazy" />}
      <Md text={body(p)} className="n-muted mt-6" />
      <Cta />
      {others.length > 0 && (
        <div className="mt-12">
          <div className="font-display text-xl font-semibold">{ru ? 'Читайте также' : 'Yana oʻqing'}</div>
          <div className="mt-4 flex flex-col gap-2">
            {others.map((o) => <Link key={o.slug} to={`/maqolalar/${o.slug}`} className={cls('n-acc font-semibold hover:underline')}>{title(o)}</Link>)}
          </div>
        </div>
      )}
    </div>
  );
}
