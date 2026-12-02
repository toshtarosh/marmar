import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, MessageCircle, Phone } from 'lucide-react';
import { useSite } from '../../lib/site';
import { cls, money, phoneHref } from '../../lib/format';
import { Placeholder, ProductTile } from '../ui';

export default function Product() {
  const { id } = useParams();
  const nav = useNavigate();
  const { products, categories, loc, t, settings, lang } = useSite();
  const p = products.find((x) => x.id === id);
  const [idx, setIdx] = useState(0);
  const strip = useRef<HTMLDivElement>(null);

  if (!p) {
    return (
      <div className="p-8 text-center">
        <p className="text-ink-500">{t('product.not_found')}</p>
        <Link to="/katalog" className="ap-btn-ghost mt-6">{t('nav.catalog')}</Link>
      </div>
    );
  }
  const cat = categories.find((c) => c.id === p.category_id);
  const related = products.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 6);
  const imgs = p.images.length ? p.images : [''];

  return (
    <div className="pb-24">
      <div className="relative">
        <div ref={strip} className="no-scrollbar snap-x-mand flex overflow-x-auto"
          onScroll={(e) => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / el.clientWidth)); }}>
          {imgs.map((u, i) => (
            <div key={i} className="snap-start-al aspect-[4/5] w-full shrink-0">
              {u ? <img src={u} alt={loc(p, 'name')} className="h-full w-full object-cover" /> : <Placeholder className="h-full w-full" />}
            </div>
          ))}
        </div>
        <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/katalog'))} className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink-800 shadow-soft backdrop-blur" aria-label={t('btn.back')}><ChevronLeft size={22} /></button>
        {imgs.length > 1 && (
          <div className="absolute inset-x-0 bottom-8 flex justify-center gap-1.5">
            {imgs.map((_, i) => <span key={i} className={cls('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-gold-400' : 'w-1.5 bg-white/80')} />)}
          </div>
        )}
      </div>
      <div className="marble-card relative -mt-6 rounded-t-[30px] px-5 pb-6 pt-6 shadow-soft">
        {cat && <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-jade-600">{loc(cat, 'name')}</div>}
        <h1 className="mt-1.5 font-display text-[34px] font-semibold leading-[1.05] text-ink-900">{loc(p, 'name')}</h1>
        <div className="gold-text mt-3 font-display text-[28px] font-bold">{p.price ? money(p.price, settings.currency, lang) : t('price.on_request')}</div>
        {loc(p, 'desc') && <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.7] text-ink-600">{loc(p, 'desc')}</p>}
      </div>

      {related.length > 0 && (
        <div className="mt-8">
          <div className="mb-3 px-5 font-display text-[24px] font-semibold text-ink-900">{t('catalog.featured')}</div>
          <div className="no-scrollbar snap-x-mand flex gap-3 overflow-x-auto px-5 pb-3">{related.map((r) => <ProductTile key={r.id} p={r} wide />)}</div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-[78px] z-40 mx-auto flex max-w-xl gap-2 px-4">
        {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="ap-btn-ghost !px-4" aria-label={t('btn.call')}><Phone size={18} /></a>}
        <Link to={`/ariza?product=${p.id}`} className="ap-btn-gold flex-1"><MessageCircle size={18} />{t('btn.order')}</Link>
      </div>
    </div>
  );
}
