import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mountain, Phone } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref } from '../lib/format';
import OrderForm from './OrderForm';
import ProductCard, { priceText } from './ProductCard';
import { findProduct, productPath } from '../lib/types';
import { Img } from '../lib/img';
import { catSlug, IMG_SIZES } from '../seo/meta.js';
import Breadcrumbs from './Breadcrumbs';

export default function ProductPage() {
  const { id } = useParams();
  const { products, categories, loc, t, settings, lang } = useSite();
  const p = findProduct(products, id);
  const [img, setImg] = useState(0);

  if (!p) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="n-muted">{t('product.not_found')}</p>
        <Link to="/katalog" className="btn-ghost mt-6"><ArrowLeft size={16} />{t('nav.catalog')}</Link>
      </div>
    );
  }
  // eski manzil (/mahsulot/<uuid>) — yangi o'qiladigan manzilga
  if (p.slug && id !== p.slug) return <Navigate to={productPath(p)} replace />;
  const cat = categories.find((c) => c.id === p.category_id);
  const related = products.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 4);
  const desc = loc(p, 'desc');
  const name = loc(p, 'name');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-14">
      <Breadcrumbs items={[{ to: '/katalog', label: t('nav.catalog') }, ...(cat ? [{ to: `/katalog/${catSlug(cat)}`, label: loc(cat, 'name') }] : []), { label: name }]} />
      <div className="mt-2 grid gap-8 md:grid-cols-2 md:gap-14">
        <div>
          <div className="n-card aspect-[4/5] overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 30% 20%, #f4f6f7 0%, #dfe5e9 55%, #c9d2d8 100%)' }}>
            {p.images[img] ? <Img key={p.images[img]} src={p.images[img]} sizes={IMG_SIZES.main} priority={img === 0} alt={img ? `${name} — ${img + 1}` : name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[#8a97a3]"><Mountain size={60} strokeWidth={1.5} /></div>}
          </div>
          {p.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {p.images.map((u, i) => (
                <button key={u + i} onClick={() => setImg(i)} aria-label={`${name} — ${i + 1}`} aria-pressed={i === img} className={cls('h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2', i === img ? 'border-[color:var(--acc)]' : 'border-transparent opacity-70')}>
                  <Img src={u} sizes="64px" alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          {cat && <div className="n-muted text-sm font-semibold">{loc(cat, 'name')}</div>}
          <h1 className="section-title mt-2">{name}</h1>
          <div className="n-acc mt-4 text-2xl font-extrabold">{priceText(p, settings.currency, lang, t('price.on_request'))}</div>
          {(p.size || p.material) && (
            <dl className="mt-5 grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
              {p.size && <><dt className="n-muted">{t('product.size')}</dt><dd className="font-semibold">{p.size}</dd></>}
              {p.material && <><dt className="n-muted">{t('product.material')}</dt><dd className="font-semibold">{p.material}</dd></>}
            </dl>
          )}
          {desc && <div className="n-muted mt-6 whitespace-pre-line leading-relaxed">{desc}</div>}
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="btn-ghost mt-6"><Phone size={16} />{settings.phones[0]}</a>}
          <div className="mt-8"><OrderForm productId={p.id} /></div>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-20">
          <h2 className="section-title !text-3xl">{t('catalog.featured')}</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </div>
      )}
    </div>
  );
}
