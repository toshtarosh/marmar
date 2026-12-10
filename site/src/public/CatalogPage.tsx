import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PRODUCT_TYPES } from '../lib/types';
import { useSite } from '../lib/site';
import { cls } from '../lib/format';
import ProductCard from './ProductCard';

export default function CatalogPage() {
  const { slug } = useParams();
  const { products, categories, t, loc, lang } = useSite();
  const [type, setType] = useState('');
  const cat = categories.find((c) => c.slug === slug);
  const inCat = cat ? products.filter((p) => p.category_id === cat.id) : products;
  // faqat shu toifadagi mahsulotlarda uchraydigan turlar ko'rsatiladi
  const types = PRODUCT_TYPES.filter((ty) => inCat.some((p) => (p.types || []).includes(ty.id)));
  const list = type ? inCat.filter((p) => (p.types || []).includes(type)) : inCat;
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{cat ? loc(cat, 'name') : t('nav.catalog')}</h1>
      <div className="no-scrollbar -mx-4 mb-8 mt-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Link to="/katalog" className={cls('n-chip', !cat && 'on')}>{t('catalog.all')}</Link>
        {categories.map((c) => (
          <Link key={c.id} to={`/katalog/${c.slug}`} className={cls('n-chip', cat?.id === c.id && 'on')}>{loc(c, 'name')}</Link>
        ))}
      </div>
      {types.length > 0 && (
        <div className="no-scrollbar -mx-4 -mt-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button type="button" onClick={() => setType('')} className={cls('n-chip !py-1.5 text-sm', !type && 'on')}>{lang === 'ru' ? 'Все формы' : 'Barcha turlar'}</button>
          {types.map((ty) => (
            <button key={ty.id} type="button" onClick={() => setType(type === ty.id ? '' : ty.id)} className={cls('n-chip !py-1.5 text-sm', type === ty.id && 'on')}>{lang === 'ru' ? ty.ru : ty.uz}</button>
          ))}
        </div>
      )}
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="n-card n-muted p-10 text-center">{t('catalog.empty')}</p>}
    </div>
  );
}
