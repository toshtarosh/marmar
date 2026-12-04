import { Link, useParams } from 'react-router-dom';
import { useSite } from '../lib/site';
import { cls } from '../lib/format';
import ProductCard from './ProductCard';

export default function CatalogPage() {
  const { slug } = useParams();
  const { products, categories, t, loc } = useSite();
  const cat = categories.find((c) => c.slug === slug);
  const list = cat ? products.filter((p) => p.category_id === cat.id) : products;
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
      {list.length
        ? <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        : <p className="n-card n-muted p-10 text-center">{t('catalog.empty')}</p>}
    </div>
  );
}
