import { Link } from 'react-router-dom';
import { Mountain } from 'lucide-react';
import { useSite } from '../lib/site';
import { money } from '../lib/format';
import { productPath, type Product } from '../lib/types';
import { Img } from '../lib/img';
import { IMG_SIZES } from '../seo/meta.js';

export function priceText(p: Product, currency: string, lang: 'uz' | 'ru', onRequest: string): string {
  return p.price ? money(p.price, currency, lang) : onRequest;
}

/** eager: birinchi ekrandagi kartalar (rasm kechiktirilmasdan yuklanadi).
 *  Rasm va nom — mahsulot sahifasiga; pastda "Batafsil" va "Buyurtma" (mahsulot formaga o'zi tushadi). */
export default function ProductCard({ p, eager }: { p: Product; eager?: boolean }) {
  const { loc, t, settings, lang, categories } = useSite();
  const cat = categories.find((c) => c.id === p.category_id);
  const img = p.images[0];
  const to = productPath(p);
  const name = loc(p, 'name');
  return (
    <div className="n-card group relative flex flex-col overflow-hidden">
      <Link to={to} className="relative block aspect-[4/5] overflow-hidden bg-[color:var(--m-stone,#ebe7df)]" tabIndex={-1} aria-hidden="true">
        {img
          ? <Img src={img} sizes={IMG_SIZES.card} alt={name} loading={eager ? 'eager' : 'lazy'} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
          : <span className="grid h-full w-full place-items-center text-[color:var(--ink3)]"><Mountain size={44} strokeWidth={1.6} /></span>}
        {p.featured && <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#7a5f2a]">{t('catalog.featured')}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {(cat || p.size) && <div className="n-muted text-[12px] font-semibold">{[cat && loc(cat, 'name'), p.size].filter(Boolean).join(' · ')}</div>}
        <h3 className="mt-0.5 text-[15.5px] font-bold leading-snug sm:text-[16px]"><Link to={to} className="hover:underline">{name}</Link></h3>
        <div className="mt-auto pt-2.5 text-[15px] font-extrabold text-[color:var(--ink)]">{priceText(p, settings.currency, lang, t('price.on_request'))}</div>
        <div className="mt-3 flex flex-col-reverse gap-1.5 sm:grid sm:grid-cols-2 sm:gap-2">
          <Link to={to} className="inline-flex min-h-[40px] items-center justify-center rounded-[10px] border border-[color:var(--m-card-brd,#ddd6cb)] px-2 text-[13.5px] font-bold text-[color:var(--ink)]">{t('btn.details')}</Link>
          <Link to={`/buyurtma?product=${encodeURIComponent(p.id)}`} className="m-card-btn !px-2 text-[13.5px]" aria-label={`${t('product.order')}: ${name}`}>{t('product.order')}</Link>
        </div>
      </div>
    </div>
  );
}
