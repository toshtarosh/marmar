import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Megaphone, Newspaper } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, dateOnly } from '../lib/format';
import type { News } from '../lib/types';

export function NewsBadge({ n }: { n: News }) {
  const { t } = useSite();
  return (
    <span className={cls('g-badge', n.kind === 'promo' && 'promo')}>
      {n.kind === 'promo' ? <Megaphone size={12} /> : <Newspaper size={12} />}
      {n.kind === 'promo' ? t('news.promo') : t('news.news')}
    </span>
  );
}

function Until({ n }: { n: News }) {
  const { t, lang } = useSite();
  if (!n.ends_at) return null;
  const d = dateOnly(n.ends_at).slice(0, 5);
  return <span className="n-muted text-[12px] font-semibold">{lang === 'ru' ? `${t('news.until')} ${d}` : `${d} ${t('news.until')}`}</span>;
}

export function NewsCard({ n, wide }: { n: News; wide?: boolean }) {
  const { loc } = useSite();
  return (
    <Link to={`/yangiliklar/${n.id}`} className={cls('n-card n-press group flex flex-col overflow-hidden', wide && 'w-[78vw] max-w-[320px] shrink-0 snap-start-al')}>
      <div className="relative aspect-[16/10] overflow-hidden bg-white/40">
        {n.image
          ? <img src={n.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
          : <div className="grid h-full place-items-center n-acc" style={{ background: 'linear-gradient(150deg, var(--acc-soft), rgba(255,255,255,.4))' }}>{n.kind === 'promo' ? <Megaphone size={34} /> : <Newspaper size={34} />}</div>}
        <span className="absolute left-3 top-3"><NewsBadge n={n} /></span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="line-clamp-2 text-[16px] font-bold leading-snug">{loc(n, 'title')}</div>
        <div className="n-muted mt-1 line-clamp-2 text-[13.5px] leading-snug">{loc(n, 'body')}</div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="n-muted text-[12px]">{dateOnly(n.created_at)}</span>
          <Until n={n} />
        </div>
      </div>
    </Link>
  );
}

/** Bosh sahifadagi qator (gorizontal) */
export function NewsStrip({ title, className }: { title?: string; className?: string }) {
  const { news, t } = useSite();
  if (!news.length) return null;
  return (
    <section className={className}>
      <div className="mb-3 flex items-end justify-between gap-3 px-5">
        <h2 className="n-h2">{title || t('news.title')}</h2>
        <Link to="/yangiliklar" className="n-acc flex shrink-0 items-center gap-0.5 py-1 text-[14px] font-bold">{t('app.see_all')}<ArrowRight size={15} /></Link>
      </div>
      <div className="no-scrollbar flex snap-x-mand scroll-px-5 gap-3 overflow-x-auto px-5 pb-3">
        {news.slice(0, 8).map((n) => <NewsCard key={n.id} n={n} wide />)}
      </div>
    </section>
  );
}

export function NewsList() {
  const { news, t } = useSite();
  if (!news.length) return <p className="n-card n-muted p-10 text-center">{t('news.empty')}</p>;
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{news.map((n) => <NewsCard key={n.id} n={n} />)}</div>;
}

export function NewsDetail({ orderPath }: { orderPath: string }) {
  const { id } = useParams();
  const { news, loc, t, ready } = useSite();
  const n = news.find((x) => x.id === id);
  if (!n) return ready ? <p className="n-card n-muted p-10 text-center">{t('news.empty')}</p> : null;
  return (
    <article className="n-card overflow-hidden">
      {n.image && <img src={n.image} alt="" decoding="async" className="aspect-[16/9] w-full object-cover" />}
      <div className="p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-3"><NewsBadge n={n} /><span className="n-muted text-[13px]">{dateOnly(n.created_at)}</span><Until n={n} /></div>
        <h1 className="n-serif mt-3 text-[28px] font-semibold leading-tight sm:text-[38px]">{loc(n, 'title')}</h1>
        <div className="mt-4 whitespace-pre-line text-[16px] leading-relaxed text-[color:var(--ink)]">{loc(n, 'body')}</div>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/yangiliklar" className="n-btn-ghost"><ArrowLeft size={16} />{t('news.title')}</Link>
          {n.kind === 'promo' && <Link to={orderPath} className="n-btn">{t('btn.order')}<ArrowRight size={16} /></Link>}
        </div>
      </div>
    </article>
  );
}
