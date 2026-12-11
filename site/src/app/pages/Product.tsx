import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Hammer, MessageCircle, PenTool, Phone, Send, Wallet } from 'lucide-react';
import { useSite } from '../../lib/site';
import { cls, money, phoneHref, telegramHref } from '../../lib/format';
import { Placeholder, ProductTile, SectionHead } from '../ui';
import { findProduct, productPath } from '../../lib/types';

export default function Product() {
  const { id } = useParams();
  const nav = useNavigate();
  const { products, categories, loc, t, settings, lang } = useSite();
  const p = findProduct(products, id);
  const [idx, setIdx] = useState(0);

  if (!p) {
    return (
      <div className="p-8 text-center">
        <p className="n-muted">{t('product.not_found')}</p>
        <Link to="/katalog" className="n-btn mt-6">{t('app.tab.catalog')}</Link>
      </div>
    );
  }
  if (p.slug && id !== p.slug) return <Navigate to={productPath(p)} replace />;
  const cat = categories.find((c) => c.id === p.category_id);
  const related = products.filter((x) => x.id !== p.id && x.category_id === p.category_id).slice(0, 8);
  const imgs = p.images.length ? p.images : [''];
  const name = loc(p, 'name');

  return (
    <div className="pb-28">
      <div className="relative mx-3 mt-1 overflow-hidden rounded-[28px]" style={{ boxShadow: 'var(--shadow)' }}>
        <div className="no-scrollbar snap-x-mand flex overflow-x-auto"
          onScroll={(e) => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / el.clientWidth)); }}>
          {imgs.map((u, i) => (
            <div key={i} className={cls('snap-start-al w-full shrink-0', u ? 'aspect-[4/5]' : 'aspect-[5/4]')}>
              {u ? <img src={u} alt={name} className="h-full w-full object-cover" /> : <Placeholder className="h-full w-full" label={name} />}
            </div>
          ))}
        </div>
        <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/katalog'))} className="n-icon-btn absolute left-3 top-3 !bg-white/90 backdrop-blur" aria-label={t('btn.back')}><ChevronLeft size={22} /></button>
        {imgs.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {imgs.map((_, i) => <span key={i} className={cls('h-1.5 rounded-full transition-all', i === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/60')} />)}
          </div>
        )}
      </div>

      <div className="px-5 pt-5">
        {cat && <Link to={`/katalog?cat=${cat.id}`} className="n-chip !min-h-[30px] !px-3 !text-[12px]">{loc(cat, 'name')}</Link>}
        <h1 className="n-title mt-3">{name}</h1>
        <div className="n-acc mt-2 text-[24px] font-extrabold">{p.price ? money(p.price, settings.currency, lang) : t('price.on_request')}</div>
        {p.price ? <div className="n-muted mt-0.5 text-[13px]">{t('app.price_note')}</div> : null}
        {(p.size || p.material) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {p.size && <span className="n-chip !min-h-[30px] !px-3 !text-[12.5px]">{t('product.size')}: {p.size}</span>}
            {p.material && <span className="n-chip !min-h-[30px] !px-3 !text-[12.5px]">{t('product.material')}: {p.material}</span>}
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 px-4">
        {[{ i: PenTool, k: 'app.b2.t' }, { i: Hammer, k: 'app.b3.t' }, { i: Wallet, k: 'app.b4.t' }].map((x) => (
          <div key={x.k} className="n-card flex flex-col items-center px-2 py-3 text-center">
            <x.i size={20} className="n-acc" />
            <span className="mt-1.5 text-[11.5px] font-bold leading-tight">{t(x.k)}</span>
          </div>
        ))}
      </div>

      {loc(p, 'desc') && (
        <div className="n-card mx-4 mt-4 p-5">
          <div className="text-[15px] font-bold">{t('app.about_model')}</div>
          <p className="n-muted mt-2 whitespace-pre-line text-[15px] leading-[1.65]">{loc(p, 'desc')}</p>
        </div>
      )}

      {settings.telegram && (
        <div className="mx-4 mt-4">
          <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="n-btn-ghost w-full"><Send size={17} />{t('app.ask_tg')}</a>
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-9">
          <SectionHead title={t('app.similar')} />
          <div className="no-scrollbar snap-x-mand flex scroll-px-5 gap-3 overflow-x-auto px-5 pb-3">{related.map((r) => <ProductTile key={r.id} p={r} wide />)}</div>
        </div>
      )}

      <div className="n-sticky-cta">
        {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn-ghost !px-4" aria-label={t('btn.call')}><Phone size={19} /></a>}
        <Link to={`/ariza?product=${p.id}`} className="n-btn flex-1"><MessageCircle size={18} />{t('btn.order')}</Link>
      </div>
    </div>
  );
}
