import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gem } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, money } from '../lib/format';
import type { Product, Section } from '../lib/types';

/** Ekranga kirganda ohista paydo bo'ladi */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setIn(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setIn(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cls('reveal', inView && 'in', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** 0 dan qiymatgacha sanaydigan raqam */
export function Counter({ value, duration = 1600 }: { value: string; duration?: number }) {
  const target = Number(String(value).replace(/[^\d.]/g, ''));
  const isNum = Number.isFinite(target) && /^\s*[\d\s.,]+\s*$/.test(value);
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(isNum ? 0 : target);
  useEffect(() => {
    if (!isNum) return;
    const el = ref.current;
    let raf = 0, started = false;
    const run = () => {
      if (started) return; started = true;
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / duration);
        setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    if (!el || !('IntersectionObserver' in window)) { run(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { run(); io.disconnect(); } });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [isNum, target, duration]);
  return <span ref={ref}>{isNum ? n.toLocaleString('ru-RU').replace(/,/g, ' ') : value}</span>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="h-px w-7 bg-gradient-to-r from-gold-500 to-transparent" />
      <span className="ap-eyebrow">{children}</span>
    </div>
  );
}

export function SectionHead({ s, eyebrow, to, toLabel }: { s?: Section; eyebrow?: string; to?: string; toLabel?: string }) {
  const { block, t } = useSite();
  const b = block(s);
  return (
    <div className="mb-5 flex items-end justify-between gap-4 px-5">
      <div className="min-w-0">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {b.title && <h2 className="mt-2 font-display text-[30px] font-semibold leading-[1.05] text-ink-900">{b.title}</h2>}
        {b.subtitle && <p className="mt-1.5 text-[14px] leading-relaxed text-ink-500">{b.subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="flex shrink-0 items-center gap-1 rounded-full bg-white/80 px-3.5 py-2 text-[13px] font-bold text-jade-700 shadow-soft">
          {toLabel || t('app.see_all')}<ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

export function ProductTile({ p, wide }: { p: Product; wide?: boolean }) {
  const { loc, t, settings, lang, categories } = useSite();
  const cat = categories.find((c) => c.id === p.category_id);
  return (
    <Link to={`/mahsulot/${p.id}`} className={cls('group block overflow-hidden rounded-[24px] bg-white shadow-soft ring-1 ring-marble-200 transition active:scale-[.98]', wide && 'w-[68vw] max-w-[280px] shrink-0 snap-start-al')}>
      <div className="relative aspect-[4/5] overflow-hidden bg-marble-100">
        {p.images[0]
          ? <img src={p.images[0]} alt={loc(p, 'name')} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          : <div className="marble-card grid h-full place-items-center"><Gem size={40} className="text-gold-500/60" /></div>}
        {p.featured && <span className="jade-grad absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-jade">{t('catalog.featured')}</span>}
      </div>
      <div className="p-3.5">
        {cat && <div className="truncate text-[10px] font-bold uppercase tracking-[0.16em] text-jade-600">{loc(cat, 'name')}</div>}
        <div className="mt-0.5 line-clamp-2 font-display text-[19px] font-semibold leading-tight text-ink-900">{loc(p, 'name')}</div>
        <div className="mt-1.5 text-[14px] font-bold text-gold-700">{p.price ? money(p.price, settings.currency, lang) : t('price.on_request')}</div>
      </div>
    </Link>
  );
}

/** Rasm yo'q bo'lsa marmar fonida oltin belgi */
export function Placeholder({ className, icon }: { className?: string; icon?: ReactNode }) {
  return <div className={cls('marble-card grid place-items-center', className)}>{icon || <Gem size={36} className="text-gold-500/50" />}</div>;
}
