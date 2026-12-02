import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { cls } from '../lib/format';

/* ---------------- Toast ---------------- */
type ToastT = { id: number; text: string; kind: 'ok' | 'err' };
const ToastCtx = createContext<(text: string, kind?: 'ok' | 'err') => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<ToastT[]>([]);
  const push = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text, kind }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
        {list.map((t) => (
          <div key={t.id} className={cls('pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg', t.kind === 'ok' ? 'bg-slate-900 text-white' : 'bg-red-600 text-white')}>
            {t.kind === 'ok' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, footer, wide }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div className={cls('flex max-h-[94vh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl', wide ? 'sm:max-w-4xl' : 'sm:max-w-lg')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Yopish"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Confirm ---------------- */
export function useConfirm() {
  const [state, setState] = useState<{ text: string; resolve: (v: boolean) => void; danger?: boolean } | null>(null);
  const ask = useCallback((text: string, danger = false) => new Promise<boolean>((resolve) => setState({ text, resolve, danger })), []);
  const node = state ? (
    <Modal open title="Tasdiqlang" onClose={() => { state.resolve(false); setState(null); }}
      footer={<>
        <button className="a-btn-o" onClick={() => { state.resolve(false); setState(null); }}>Bekor qilish</button>
        <button className={state.danger ? 'a-btn bg-red-600 hover:bg-red-700' : 'a-btn'} onClick={() => { state.resolve(true); setState(null); }}>Ha</button>
      </>}>
      <p className="text-sm text-slate-700">{state.text}</p>
    </Modal>
  ) : null;
  return { ask, node };
}

/* ---------------- Kichik komponentlar ---------------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cls('animate-spin text-slate-400', className)} size={22} />;
}

export function Loading() {
  return <div className="grid place-items-center py-16"><Spinner /></div>;
}

export function Empty({ text, icon }: { text: string; icon?: ReactNode }) {
  return <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-slate-400">{icon}{text}</div>;
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return (
    <label className={cls('inline-flex cursor-pointer select-none items-center gap-2.5', disabled && 'pointer-events-none opacity-50')}>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cls('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-emerald-500' : 'bg-slate-300')}>
        <span className={cls('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
      {label && <span className="text-sm text-slate-700">{label}</span>}
    </label>
  );
}

export function StatCard({ label, value, hint, icon, tone = 'slate' }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; tone?: 'slate' | 'gold' | 'green' | 'blue' | 'red' }) {
  const tones = { slate: 'bg-slate-100 text-slate-600', gold: 'bg-amber-100 text-amber-700', green: 'bg-emerald-100 text-emerald-700', blue: 'bg-sky-100 text-sky-700', red: 'bg-rose-100 text-rose-700' };
  return (
    <div className="a-card !p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-semibold text-slate-500">{label}</div>
        {icon && <div className={cls('grid h-8 w-8 place-items-center rounded-lg', tones[tone])}>{icon}</div>}
      </div>
      <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label className="a-label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

/* ---------------- Davr tanlash ---------------- */
export type RangeKey = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'custom';
export interface Range { key: RangeKey; from: Date; to: Date }

export function makeRange(key: RangeKey, customFrom?: string, customTo?: string): Range {
  const now = new Date();
  const sod = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const eod = (d: Date) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };
  const back = (n: number) => { const x = sod(now); x.setDate(x.getDate() - n); return x; };
  switch (key) {
    case 'today': return { key, from: sod(now), to: eod(now) };
    case 'yesterday': return { key, from: back(1), to: eod(back(1)) };
    case '7d': return { key, from: back(6), to: eod(now) };
    case '30d': return { key, from: back(29), to: eod(now) };
    case '90d': return { key, from: back(89), to: eod(now) };
    default: {
      const f = customFrom ? sod(new Date(customFrom)) : back(29);
      const t = customTo ? eod(new Date(customTo)) : eod(now);
      return { key: 'custom', from: f, to: t < f ? eod(f) : t };
    }
  }
}

const RANGE_LABEL: Record<RangeKey, string> = { today: 'Bugun', yesterday: 'Kecha', '7d': '7 kun', '30d': '30 kun', '90d': '90 kun', custom: 'Oraliq' };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const [f, setF] = useState(iso(value.from));
  const [t, setT] = useState(iso(value.to));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="no-scrollbar flex overflow-x-auto rounded-lg border border-slate-200 bg-white p-0.5">
        {(Object.keys(RANGE_LABEL) as RangeKey[]).map((k) => (
          <button key={k} onClick={() => onChange(makeRange(k, f, t))}
            className={cls('shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition', value.key === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>{RANGE_LABEL[k]}</button>
        ))}
      </div>
      {value.key === 'custom' && (
        <div className="flex items-center gap-1.5">
          <input type="date" className="a-input !w-auto !py-1.5" value={f} onChange={(e) => { setF(e.target.value); onChange(makeRange('custom', e.target.value, t)); }} />
          <span className="text-slate-400">—</span>
          <input type="date" className="a-input !w-auto !py-1.5" value={t} onChange={(e) => { setT(e.target.value); onChange(makeRange('custom', f, e.target.value)); }} />
        </div>
      )}
    </div>
  );
}

/* ---------------- Grafiklar (SVG, tashqi kutubxonasiz) ---------------- */
export function LineChart({ data, series }: {
  data: { label: string; values: number[] }[];
  series: { name: string; color: string }[];
}) {
  const W = 640, H = 220, P = { l: 32, r: 10, t: 12, b: 26 };
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  const nice = Math.ceil(max / 4) * 4 || 4;
  const x = (i: number) => P.l + (data.length <= 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (data.length - 1));
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - v / nice);
  const [hover, setHover] = useState<number | null>(null);
  const step = Math.max(1, Math.ceil(data.length / 8));
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map((g) => {
          const v = (nice / 4) * g;
          return <g key={g}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeDasharray={g ? '3 4' : ''} /><text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{v}</text></g>;
        })}
        {data.map((d, i) => (i % step === 0 || i === data.length - 1) && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#94a3b8">{d.label}</text>)}
        {series.map((s, si) => {
          const pts = data.map((d, i) => `${x(i)},${y(d.values[si] || 0)}`).join(' ');
          const area = `${x(0)},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`;
          return <g key={s.name}>
            {si === 0 && <polygon points={area} fill={s.color} opacity=".08" />}
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            {data.length <= 31 && data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d.values[si] || 0)} r={hover === i ? 4 : 2.5} fill={s.color} />)}
          </g>;
        })}
        {data.map((_, i) => (
          <rect key={i} x={x(i) - (W / Math.max(data.length, 1)) / 2} y={0} width={W / Math.max(data.length, 1)} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="#cbd5e1" />}
      </svg>
      {hover !== null && data[hover] && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white shadow">
          <b>{data[hover].label}</b>{series.map((s, si) => <span key={s.name} className="ml-2"><span style={{ color: s.color }}>●</span> {s.name}: {data[hover].values[si]}</span>)}
        </div>
      )}
      <div className="mt-2 flex gap-4 text-xs text-slate-500">{series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: s.color }} />{s.name}</span>)}</div>
    </div>
  );
}

export function BarList({ items, empty = "Ma'lumot yo'q" }: { items: { label: ReactNode; value: number; sub?: ReactNode }[]; empty?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <Empty text={empty} />;
  return (
    <div className="space-y-1.5">
      {items.map((it, i) => (
        <div key={i} className="relative overflow-hidden rounded-lg">
          <div className="absolute inset-y-0 left-0 rounded-lg bg-amber-100/70" style={{ width: `${(it.value / max) * 100}%` }} />
          <div className="relative flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="truncate text-slate-700">{it.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">{it.value}{it.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Donut({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const R = 42, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="h-28 w-28 shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="#f1f5f9" strokeWidth="14" />
        {total > 0 && parts.map((p) => {
          const len = (p.value / total) * C;
          const el = <circle key={p.label} cx="50" cy="50" r={R} fill="none" stroke={p.color} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} />;
          acc += len;
          return el;
        })}
      </svg>
      <div className="space-y-1.5 text-sm">
        {parts.map((p) => (
          <div key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
            <span className="text-slate-600">{p.label}</span>
            <b className="tabular-nums text-slate-900">{p.value}</b>
            <span className="text-xs text-slate-400">{total ? Math.round((p.value / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
