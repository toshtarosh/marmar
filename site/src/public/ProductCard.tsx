import { Link } from 'react-router-dom';
import { ArrowUpRight, Gem } from 'lucide-react';
import { useSite } from '../lib/site';
import { money } from '../lib/format';
import type { Product } from '../lib/types';

export function priceText(p: Product, currency: string, lang: 'uz' | 'ru', onRequest: string): string {
  return p.price ? money(p.price, currency, lang) : onRequest;
}

export default function ProductCard({ p }: { p: Product }) {
  const { loc, t, settings, lang, categories } = useSite();
  const cat = categories.find((c) => c.id === p.category_id);
  const img = p.images[0];
  return (
    <Link to={`/mahsulot/${p.id}`} className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-granite-900 transition hover:border-gold-500/40">
      <div className="relative aspect-[4/5] overflow-hidden bg-granite-850">
        {img
          ? <img src={img} alt={loc(p, 'name')} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          : <div className="grid h-full w-full place-items-center text-white/15"><Gem size={48} /></div>}
        {p.featured && <span className="absolute left-3 top-3 rounded-full bg-gold-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-granite-950">{t('catalog.featured')}</span>}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-granite-900 to-transparent" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        {cat && <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-500/80">{loc(cat, 'name')}</div>}
        <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-white">{loc(p, 'name')}</h3>
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-sm font-semibold text-gold-300">{priceText(p, settings.currency, lang, t('price.on_request'))}</span>
          <span className="grid h-8 w-8 place-items-center rounded-full border border-white/10 text-white/60 transition group-hover:border-gold-400 group-hover:text-gold-300"><ArrowUpRight size={16} /></span>
        </div>
      </div>
    </Link>
  );
}
