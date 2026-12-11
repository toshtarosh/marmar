import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Mountain } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, money } from '../lib/format';
import { productPath, type Product } from '../lib/types';

/** Ekranga kirganda ohista paydo bo'ladi */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setIn(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setIn(true); io.disconnect(); } }, { rootMargin: '0px 0px -6% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cls('n-reveal', inView && 'in', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** Bo'lim sarlavhasi + "Hammasi" havolasi */
export function SectionHead({ title, subtitle, to, toLabel }: { title?: string; subtitle?: string; to?: string; toLabel?: string }) {
  const { t } = useSite();
  if (!title) return null;
  return (
    <div className="mb-3 flex items-end justify-between gap-3 px-5">
      <div className="min-w-0">
        <h2 className="n-h2">{title}</h2>
        {subtitle && <p className="n-muted mt-1 text-[14px] leading-snug">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="n-acc flex shrink-0 items-center gap-0.5 py-1 text-[14px] font-bold">
          {toLabel || t('app.see_all')}<ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

/** Rasm yo'q bo'lsa — tabiiy tosh fakturasi */
export function Placeholder({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cls('relative grid place-items-center overflow-hidden', className)}
      style={{ background: 'radial-gradient(120% 90% at 30% 20%, #f4f6f7 0%, #dfe5e9 55%, #c9d2d8 100%)' }}>
      <div className="flex flex-col items-center gap-1.5 text-[#8a97a3]">
        <Mountain size={34} strokeWidth={1.6} />
        {label && <span className="px-3 text-center text-[12px] font-semibold">{label}</span>}
      </div>
    </div>
  );
}

export function ProductTile({ p, wide }: { p: Product; wide?: boolean }) {
  const { loc, t, settings, lang, categories } = useSite();
  const cat = categories.find((c) => c.id === p.category_id);
  return (
    <Link to={productPath(p)} className={cls('n-card n-press block overflow-hidden', wide && 'w-[64vw] max-w-[250px] shrink-0 snap-start-al')}>
      <div className="relative aspect-[4/5] overflow-hidden">
        {p.images[0]
          ? <img src={p.images[0]} alt={loc(p, 'name')} loading="lazy" className="h-full w-full object-cover" />
          : <Placeholder className="h-full w-full" />}
        {p.featured && <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[color:var(--acc-d)] shadow-sm">{t('catalog.featured')}</span>}
      </div>
      <div className="p-3">
        {cat && <div className="n-muted truncate text-[12px] font-semibold">{loc(cat, 'name')}</div>}
        <div className="mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug">{loc(p, 'name')}</div>
        {p.size && <div className="n-muted mt-0.5 truncate text-[12px] font-semibold">{t('product.size')}: {p.size}</div>}
        <div className="n-acc mt-1.5 text-[15px] font-extrabold">{p.price ? money(p.price, settings.currency, lang) : t('price.on_request')}</div>
      </div>
    </Link>
  );
}

/** Bo'sh holat */
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="n-card mx-4 flex flex-col items-center px-6 py-9 text-center">
      <div className="n-soft grid h-16 w-16 place-items-center rounded-full text-[color:var(--acc-d)]">{icon}</div>
      <div className="mt-4 text-[17px] font-bold">{title}</div>
      {text && <p className="n-muted mt-1.5 text-[14px] leading-relaxed">{text}</p>}
      {action && <div className="mt-5 w-full">{action}</div>}
    </div>
  );
}
