import { Link } from 'react-router-dom';
import { ArrowUpRight, Mountain } from 'lucide-react';
import { useSite } from '../lib/site';
import { money } from '../lib/format';
import { productPath, type Product } from '../lib/types';
import { Img } from '../lib/img';
import { IMG_SIZES } from '../seo/meta.js';

export function priceText(p: Product, currency: string, lang: 'uz' | 'ru', onRequest: string): string {
  return p.price ? money(p.price, currency, lang) : onRequest;
}

/** eager: birinchi ekrandagi kartalar (rasm kechiktirilmasdan yuklanadi) */
export default function ProductCard({ p, eager }: { p: Product; eager?: boolean }) {
  const { loc, t, settings, lang, categories } = useSite();
  const cat = categories.find((c) => c.id === p.category_id);
  const img = p.images[0];
  return (
    <Link to={productPath(p)} className="n-card group relative flex flex-col overflow-hidden transition hover:-translate-y-1">
      <div className="relative aspect-[4/5] overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 30% 20%, #f4f6f7 0%, #dfe5e9 55%, #c9d2d8 100%)' }}>
        {img
          ? <Img src={img} sizes={IMG_SIZES.card} alt={loc(p, 'name')} loading={eager ? 'eager' : 'lazy'} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          : <div className="grid h-full w-full place-items-center text-[#8a97a3]"><Mountain size={44} strokeWidth={1.6} /></div>}
        {p.featured && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[color:var(--acc-d)]">{t('catalog.featured')}</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        {cat && <div className="n-muted text-[12px] font-semibold">{loc(cat, 'name')}</div>}
        <h3 className="mt-0.5 text-[16px] font-bold leading-snug">{loc(p, 'name')}</h3>
        {p.size && <div className="n-muted mt-1 text-[12.5px] font-semibold">{t('product.size')}: {p.size}</div>}
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="n-acc text-[15px] font-extrabold">{priceText(p, settings.currency, lang, t('price.on_request'))}</span>
          <span className="n-soft grid h-8 w-8 place-items-center rounded-full text-[color:var(--acc-d)] transition"><ArrowUpRight size={16} /></span>
        </div>
      </div>
    </Link>
  );
}
