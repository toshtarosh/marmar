import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { PRODUCT_TYPES } from '../lib/types';
import { useSite } from '../lib/site';
import { cls } from '../lib/format';
import { Md } from '../lib/md';
import { catSlug, findCat } from '../seo/meta.js';
import ProductCard from './ProductCard';
import Breadcrumbs from './Breadcrumbs';

export default function CatalogPage() {
  const { slug } = useParams();
  const { products, categories, t, loc, lang } = useSite();
  const [type, setType] = useState('');
  // mahsuloti bor toifalargina ko'rsatiladi (bo'sh bo'lim — bo'sh sahifa bo'lmasin)
  const cats = categories.filter((c) => products.some((p) => p.category_id === c.id));
  const cat = findCat(cats, slug);
  // eski manzil (/katalog/granite) — yangisiga; bo'sh yoki noma'lum toifa — umumiy katalogga
  if (slug && !cat) return <Navigate to="/katalog" replace />;
  if (cat && slug !== catSlug(cat)) return <Navigate to={`/katalog/${catSlug(cat)}`} replace />;
  const inCat = cat ? products.filter((p) => p.category_id === cat.id) : products;
  // faqat shu toifadagi mahsulotlarda uchraydigan turlar ko'rsatiladi
  const types = PRODUCT_TYPES.filter((ty) => inCat.some((p) => (p.types || []).includes(ty.id)));
  const list = type ? inCat.filter((p) => (p.types || []).includes(type)) : inCat;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-16">
      <Breadcrumbs items={cat ? [{ to: '/katalog', label: t('nav.catalog') }, { label: loc(cat, 'name') }] : [{ label: t('nav.catalog') }]} />
      <div className="gold-line mb-5" />
      <h1 className="section-title">{cat ? loc(cat, 'name') : t('nav.catalog')}</h1>
      {/* toifa kirish matni (admin: Kategoriyalar → SEO); faqat shu tilda yozilgan bo'lsa */}
      {cat && (lang === 'ru' ? cat.intro_ru : cat.intro_uz) && <Md text={(lang === 'ru' ? cat.intro_ru : cat.intro_uz) || ''} className="n-muted mt-4 max-w-3xl" />}
      {cats.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-8 mt-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Link to="/katalog" className={cls('n-chip', !cat && 'on')}>{t('catalog.all')}</Link>
          {cats.map((c) => (
            <Link key={c.id} to={`/katalog/${catSlug(c)}`} className={cls('n-chip', cat?.id === c.id && 'on')}>{loc(c, 'name')}</Link>
          ))}
        </div>
      )}
      {types.length > 0 && (
        <div className={cls('no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0', cats.length > 0 ? '-mt-4' : 'mt-8')}>
          <button type="button" onClick={() => setType('')} className={cls('n-chip !py-1.5 text-sm', !type && 'on')}>{lang === 'ru' ? 'Все формы' : 'Barcha turlar'}</button>
          {types.map((ty) => (
            <button key={ty.id} type="button" onClick={() => setType(type === ty.id ? '' : ty.id)} className={cls('n-chip !py-1.5 text-sm', type === ty.id && 'on')}>{lang === 'ru' ? ty.ru : ty.uz}</button>
          ))}
        </div>
      )}
      {list.length
        ? <div className={cls('grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4', !cats.length && !types.length && 'mt-8')}>{list.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div>
        : <p className={cls('n-card n-muted p-10 text-center', !cats.length && !types.length && 'mt-8')}>{t('catalog.empty')}</p>}
    </div>
  );
}
