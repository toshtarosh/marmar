import { useState } from 'react';
import { useSite } from '../../lib/site';
import { cls } from '../../lib/format';
import { Eyebrow, ProductTile, Reveal } from '../ui';

export default function Catalog() {
  const { products, categories, t, loc, sections, block } = useSite();
  const [cat, setCat] = useState('');
  const s = sections.find((x) => x.key === 'app_products');
  const list = cat ? products.filter((p) => p.category_id === cat) : products;
  return (
    <div className="pt-6">
      <div className="px-5">
        <Eyebrow>{t('app.tab.catalog')}</Eyebrow>
        <h1 className="ap-title mt-2">{block(s).title || t('nav.catalog')}</h1>
        {block(s).subtitle && <p className="mt-2 text-[14px] text-ink-500">{block(s).subtitle}</p>}
      </div>
      {categories.length > 0 && (
        <div className="no-scrollbar sticky top-14 z-30 mt-5 flex gap-2 overflow-x-auto bg-marble-50/70 px-5 py-3 backdrop-blur-xl">
          {[{ id: '', label: t('catalog.all') }, ...categories.map((c) => ({ id: c.id, label: loc(c, 'name') }))].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)}
              className={cls('shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition', cat === c.id ? 'jade-grad text-white shadow-jade' : 'bg-white text-ink-600 shadow-soft ring-1 ring-marble-200')}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {list.length ? (
        <div className="mt-3 grid grid-cols-2 gap-3 px-4">
          {list.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 60}><ProductTile p={p} /></Reveal>)}
        </div>
      ) : (
        <p className="mx-5 mt-6 rounded-[24px] bg-white/70 p-8 text-center text-ink-500 ring-1 ring-marble-200">{t('catalog.empty')}</p>
      )}
    </div>
  );
}
