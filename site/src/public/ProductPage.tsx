import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Gem, Phone } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref } from '../lib/format';
import OrderForm from './OrderForm';
import ProductCard, { priceText } from './ProductCard';

export default function ProductPage() {
  const { id } = useParams();
  const { products, categories, loc, t, settings, lang } = useSite();
  const p = products.find((x) => x.id === id);
  const [img, setImg] = useState(0);

  if (!p) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-white/60">{t('product.not_found')}</p>
        <Link to="/katalog" className="btn-ghost mt-6"><ArrowLeft size={16} />{t('nav.catalog')}</Link>
      </div>
    );
  }
  const cat = categories.find((c) => c.id === p.category_id);
  const related = products.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 4);
  const desc = loc(p, 'desc');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-14">
      <Link to={cat ? `/katalog/${cat.slug}` : '/katalog'} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-gold-300"><ArrowLeft size={16} />{cat ? loc(cat, 'name') : t('nav.catalog')}</Link>
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-14">
        <div>
          <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-white/5 bg-granite-900">
            {p.images[img] ? <img src={p.images[img]} alt={loc(p, 'name')} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-white/15"><Gem size={64} /></div>}
          </div>
          {p.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {p.images.map((u, i) => (
                <button key={u + i} onClick={() => setImg(i)} className={cls('h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2', i === img ? 'border-gold-500' : 'border-transparent opacity-70')}>
                  <img src={u} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          {cat && <div className="text-xs font-semibold uppercase tracking-widest text-gold-500">{loc(cat, 'name')}</div>}
          <h1 className="mt-2 font-display text-4xl font-semibold leading-tight text-white md:text-5xl">{loc(p, 'name')}</h1>
          <div className="mt-4 text-2xl font-semibold text-gold-300">{priceText(p, settings.currency, lang, t('price.on_request'))}</div>
          {desc && <div className="mt-6 whitespace-pre-line leading-relaxed text-white/70">{desc}</div>}
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="btn-ghost mt-6"><Phone size={16} />{settings.phones[0]}</a>}
          <div className="mt-8"><OrderForm productId={p.id} /></div>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-20">
          <h2 className="font-display text-3xl text-white">{t('catalog.featured')}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </div>
      )}
    </div>
  );
}
