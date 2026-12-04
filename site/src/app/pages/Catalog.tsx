import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Gem, Search, X } from 'lucide-react';
import { useSite } from '../../lib/site';
import { cls } from '../../lib/format';
import { Empty, ProductTile, Reveal } from '../ui';

type Sort = 'rec' | 'cheap' | 'exp';

export default function Catalog() {
  const { products, categories, t, loc } = useSite();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [sort, setSort] = useState<Sort>('rec');
  const cat = params.get('cat') || '';
  const setCat = (id: string) => { const p = new URLSearchParams(params); if (id) p.set('cat', id); else p.delete('cat'); setParams(p, { replace: true }); };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let r = products.filter((p) => (!cat || p.category_id === cat)
      && (!s || [p.name_uz, p.name_ru, p.desc_uz, p.desc_ru].join(' ').toLowerCase().includes(s)));
    if (sort !== 'rec') {
      r = r.slice().sort((a, b) => {
        const x = a.price ?? Infinity, y = b.price ?? Infinity;
        return sort === 'cheap' ? x - y : (b.price ?? -1) - (a.price ?? -1);
      });
    }
    return r;
  }, [products, cat, q, sort]);

  return (
    <div className="pt-3">
      <div className="px-5">
        <h1 className="n-title">{t('app.tab.catalog')}</h1>
      </div>
      <div className="mt-4 px-4">
        <label className="n-search !bg-white">
          <Search size={20} className="shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('app.search_ph')} enterKeyHint="search" aria-label={t('app.search_ph')} />
          {q && <button onClick={() => setQ('')} className="grid h-7 w-7 place-items-center rounded-full bg-[#eef1f3]" aria-label="Tozalash"><X size={15} /></button>}
        </label>
      </div>

      {categories.length > 0 && (
        <div className="no-scrollbar sticky top-[calc(56px+env(safe-area-inset-top))] z-30 mt-3 flex gap-2 overflow-x-auto px-4 py-2.5" style={{ background: 'color-mix(in srgb, var(--bg) 85%, transparent)', backdropFilter: 'blur(14px)' }}>
          {[{ id: '', label: t('catalog.all') }, ...categories.map((c) => ({ id: c.id, label: loc(c, 'name') }))].map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={cls('n-chip', cat === c.id && 'on')}>{c.label}</button>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between px-5">
        <span className="n-muted text-[13px] font-semibold">{list.length} {t('app.models')}</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-[12px] bg-white px-3 py-2 text-[13px] font-bold text-[color:var(--ink)] shadow-[inset_0_0_0_1px_var(--line)]" aria-label={t('app.sort')}>
          <option value="rec">{t('app.sort.rec')}</option>
          <option value="cheap">{t('app.sort.cheap')}</option>
          <option value="exp">{t('app.sort.exp')}</option>
        </select>
      </div>

      {list.length ? (
        <div className="mt-3 grid grid-cols-2 gap-3 px-4">
          {list.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 50}><ProductTile p={p} /></Reveal>)}
        </div>
      ) : (
        <div className="mt-4">
          <Empty icon={<Gem size={28} />} title={products.length ? t('app.nothing_found') : t('app.catalog_soon')} text={products.length ? t('app.nothing_found_d') : t('app.catalog_soon_d')}
            action={(q || cat) ? <button className="n-btn-soft w-full" onClick={() => { setQ(''); setCat(''); }}>{t('catalog.all')}</button> : undefined} />
        </div>
      )}
    </div>
  );
}
