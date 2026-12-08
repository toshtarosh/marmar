import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, Mountain, Phone, Plus } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, money, phoneHref } from '../lib/format';
import { saveDraft, type CalcLine } from './orderDraft';

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="g-stepper" role="group" aria-label={label}>
      <button type="button" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} aria-label="−"><Minus size={16} /></button>
      <b>{value}</b>
      <button type="button" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} aria-label="+"><Plus size={16} /></button>
    </div>
  );
}

export default function Calculator({ orderPath }: { orderPath: string }) {
  const { products, settings, t, loc, lang } = useSite();
  const nav = useNavigate();
  const priced = useMemo(() => products.filter((p) => p.price != null && Number(p.price) > 0), [products]);
  const [pid, setPid] = useState<string>(() => priced[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [ex, setEx] = useState<Record<string, number>>({});
  const extras = settings.calc.extras.filter((e) => e.on);
  const cur = settings.currency;
  const p = priced.find((x) => x.id === pid) || null;

  const lines: CalcLine[] = useMemo(() => {
    const out: CalcLine[] = [];
    if (p) out.push({ name: loc(p, 'name'), qty, price: Number(p.price) * qty });
    for (const e of extras) {
      const n = ex[e.id] || 0;
      if (n > 0) out.push({ name: e[lang] || e.uz, qty: n, price: e.price > 0 ? e.price * n : null });
    }
    return out;
  }, [p, qty, extras, ex, lang, loc]);
  const total = lines.reduce((a, l) => a + (l.price || 0), 0);
  const agreed = lines.some((l) => l.price === null) || !p;

  if (!settings.calc.enabled) return null;

  const order = () => {
    saveDraft({ calc: { lines, total, productId: p?.id }, sill: undefined });
    nav(orderPath + (p ? `?product=${p.id}` : ''));
  };

  return (
    <div className="space-y-4">
      <div className="n-card p-4 sm:p-6">
        <div className="n-label">{t('calc.model')}</div>
        {priced.length ? (
          <div className="no-scrollbar -mx-1 flex snap-x-mand gap-3 overflow-x-auto px-1 pb-2">
            {priced.map((x) => {
              const on = x.id === pid;
              return (
                <button key={x.id} type="button" onClick={() => setPid(x.id)} className={cls('g-pick snap-start-al', on && 'on')} aria-pressed={on}>
                  <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-white/50">
                    {x.images[0]
                      ? <img src={x.images[0]} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      : <span className="grid h-full place-items-center text-[color:var(--ink3)]"><Mountain size={28} /></span>}
                    {on && <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-[color:var(--acc)] text-white"><Check size={16} /></span>}
                  </span>
                  <span className="mt-2 line-clamp-2 text-left text-[14px] font-bold leading-snug">{loc(x, 'name')}</span>
                  <span className="mt-0.5 text-left text-[13px] font-semibold n-acc">{money(Number(x.price), cur, lang)}</span>
                </button>
              );
            })}
            <button type="button" onClick={() => setPid('')} className={cls('g-pick snap-start-al', !pid && 'on')} aria-pressed={!pid}>
              <span className="grid aspect-[4/5] w-full place-items-center rounded-[14px] bg-white/40 text-[color:var(--ink3)]"><Mountain size={28} /></span>
              <span className="mt-2 text-left text-[14px] font-bold leading-snug">{t('calc.other')}</span>
              <span className="n-muted mt-0.5 text-left text-[13px]">{t('price.on_request')}</span>
            </button>
          </div>
        ) : (
          <p className="n-muted text-[14px]">{t('calc.empty')}</p>
        )}
        {p && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[15px] font-semibold">{t('calc.qty')}</span>
            <Stepper value={qty} min={1} max={4} onChange={setQty} label={t('calc.qty')} />
          </div>
        )}
      </div>

      {extras.length > 0 && (
        <div className="n-card p-2 sm:p-3">
          <div className="n-label px-3 pt-2">{t('calc.extras')}</div>
          {extras.map((e) => {
            const n = ex[e.id] || 0;
            const setN = (v: number) => setEx((o) => ({ ...o, [e.id]: v }));
            return (
              <div key={e.id} className="flex items-center gap-3 rounded-[16px] px-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-bold leading-snug">{e[lang] || e.uz}</div>
                  <div className="n-muted text-[13px]">{e.price > 0 ? money(e.price, cur, lang) : t('calc.agreed')}</div>
                </div>
                {Math.max(1, e.max) === 1
                  ? <button type="button" onClick={() => setN(n ? 0 : 1)} className={cls('g-toggle', n > 0 && 'on')} role="switch" aria-checked={n > 0} aria-label={e[lang] || e.uz}><span /></button>
                  : <Stepper value={n} min={0} max={Math.max(1, e.max)} onChange={setN} label={e[lang] || e.uz} />}
              </div>
            );
          })}
        </div>
      )}

      <div className="g-total">
        <div className="min-w-0">
          <div className="text-[12px] font-bold uppercase tracking-[.12em] text-[color:var(--ink2)]">{t('calc.total')}</div>
          <div className="text-[26px] font-extrabold leading-tight sm:text-[30px]">
            {total > 0 ? money(total, cur, lang) : '—'}
            {agreed && total > 0 && <span className="n-muted ml-1.5 text-[14px] font-semibold">+ {t('calc.agreed')}</span>}
          </div>
          {lines.length > 0 && (
            <ul className="n-muted mt-1.5 space-y-0.5 text-[13px]">
              {lines.map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="truncate">{l.name}{l.qty > 1 ? ` ×${l.qty}` : ''}</span><span className="shrink-0">{l.price ? money(l.price, cur, lang) : t('calc.agreed')}</span></li>)}
            </ul>
          )}
        </div>
        <button type="button" className="n-btn w-full !min-h-[54px]" onClick={order}>{t('calc.order')}</button>
        {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn-ghost w-full"><Phone size={16} />{t('btn.call')}</a>}
      </div>
      <p className="n-muted px-1 text-[13px] leading-snug">{lang === 'ru' ? settings.calc.note_ru : settings.calc.note_uz}</p>
    </div>
  );
}
