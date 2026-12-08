import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Phone, Plus, Truck, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, money, phoneHref } from '../lib/format';
import type { SillData, SillRow, SillSettings } from '../lib/types';
import { saveDraft } from './orderDraft';
import { rowPrice, sillTotal, widthBand } from './sillPrice';

interface RowIn { l: string; w: string; q: number }
interface State { stone: string; color: string; edge: string; rows: RowIn[] }
const KEY = 'marmar_sill';

const num = (v: string) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
/** hex rangni boshqasi bilan aralashtirish (eski brauzerlar uchun color-mix o'rniga) */
function mix(hex: string, to: string, k: number): string {
  const p = (h: string) => { const m = h.replace('#', ''); const f = m.length === 3 ? m.split('').map((c) => c + c).join('') : m; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0); };
  const a = p(hex); const b = p(to);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
const toRow = (r: RowIn): SillRow => ({ l: num(r.l), w: num(r.w), q: r.q });
const valid = (r: SillRow) => r.l >= 1 && r.l <= 1500 && r.w >= 1 && r.w <= 300 && r.q >= 1;

function fit(cfg: SillSettings, s: Partial<State> | null): State {
  const stone = cfg.stones.find((x) => x.id === s?.stone) || cfg.stones[0];
  const color = stone?.colors.find((x) => x.id === s?.color) || stone?.colors[0];
  const edge = cfg.edges.find((x) => x.id === s?.edge) || cfg.edges[0];
  const rows = Array.isArray(s?.rows) && s!.rows.length
    ? s!.rows.slice(0, 40).map((r) => ({ l: String(r.l ?? ''), w: String(r.w ?? ''), q: Math.min(200, Math.max(1, Number(r.q) || 1)) }))
    : [{ l: '', w: '', q: 1 }];
  return { stone: stone?.id || '', color: color?.id || '', edge: edge?.id || '', rows };
}

/** Tanlangan tosh rangida padakolnik chizmasi (birinchi o'lcham bo'yicha) */
function Preview({ hex, row, edge, lang }: { hex: string; row: SillRow | null; edge: string; lang: 'uz' | 'ru' }) {
  const l = row && row.l > 0 ? row.l : 120;
  const w = row && row.w > 0 ? row.w : 30;
  const k = Math.min(220 / l, 70 / w);
  const W = Math.max(60, l * k); const H = Math.max(18, w * k);
  const x = (320 - W) / 2 - 16; const y = 34; const t = 9;
  const sm = lang === 'ru' ? 'см' : 'sm';
  const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
  return (
    <svg viewBox="0 0 320 150" className="h-auto w-full" role="img" aria-label={`${fmt(l)} × ${fmt(w)} ${sm}`}>
      <defs>
        <linearGradient id="sl-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mix(hex, '#ffffff', .22)} />
          <stop offset="1" stopColor={hex} />
        </linearGradient>
        <linearGradient id="sl-gloss" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity=".28" /><stop offset=".6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx={x + W / 2} cy={y + H + t + 12} rx={W / 2 + 10} ry="7" fill="rgba(16,38,54,.14)" />
      <rect x={x} y={y + H - 2} width={W} height={t + 2} rx={edge === 'yumaloq' ? 6 : 1.5} fill={mix(hex, '#000000', .3)} />
      {edge === 'faska' && <rect x={x} y={y + H - 2} width={W} height="3.5" fill={mix(hex, '#ffffff', .4)} />}
      <rect x={x} y={y} width={W} height={H} rx={edge === 'yumaloq' ? 5 : 1.5} fill="url(#sl-top)" stroke="rgba(0,0,0,.12)" />
      <rect x={x} y={y} width={W} height={H} rx={edge === 'yumaloq' ? 5 : 1.5} fill="url(#sl-gloss)" />
      {/* o'lcham chiziqlari */}
      <g stroke="var(--ink2, #4f5e69)" strokeWidth="1" fill="none" opacity=".7">
        <path d={`M${x} ${y - 14}h${W}M${x} ${y - 18}v8M${x + W} ${y - 18}v8`} />
        <path d={`M${x + W + 12} ${y}v${H}M${x + W + 8} ${y}h8M${x + W + 8} ${y + H}h8`} />
      </g>
      <text x={x + W / 2} y={y - 20} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink, #13212b)">{fmt(l)} {sm}</text>
      <text x={x + W + 18} y={y + H / 2 + 4} fontSize="12" fontWeight="700" fill="var(--ink, #13212b)">{fmt(w)} {sm}</text>
    </svg>
  );
}

export default function SillOrder({ orderPath }: { orderPath: string }) {
  const { settings, t, lang } = useSite();
  const nav = useNavigate();
  const cfg = settings.sill;
  const cur = settings.currency;
  const L = (x: { uz: string; ru: string }) => (lang === 'ru' ? x.ru || x.uz : x.uz);
  const [s, setS] = useState<State>(() => {
    try { return fit(cfg, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return fit(cfg, null); }
  });
  const [err, setErr] = useState('');

  // sozlamalar keyinroq yuklansa (kesh → server) — tanlov mavjud variantlarga moslashadi
  useEffect(() => { setS((o) => fit(cfg, o)); }, [cfg]);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* */ } }, [s]);

  const stone = cfg.stones.find((x) => x.id === s.stone);
  const color = stone?.colors.find((x) => x.id === s.color);
  const edge = cfg.edges.find((x) => x.id === s.edge);
  const rows = s.rows.map(toRow);
  const data: SillData = useMemo(() => ({
    stone: s.stone, stone_name: stone?.uz || '', color: s.color, color_name: color?.uz || '', edge: s.edge, edge_name: edge?.uz || '',
    rows: rows.filter(valid),
  }), [s, stone, color, edge]); // eslint-disable-line react-hooks/exhaustive-deps
  const tot = sillTotal(cfg, data);
  const anyPrice = cfg.stones.some((x) => x.prices.some((p) => Number(p) > 0));
  const maxW = Math.max(...cfg.widths);

  if (!cfg.enabled || !cfg.stones.length) return null;

  const set = (p: Partial<State>) => { setErr(''); setS((o) => ({ ...o, ...p })); };
  const setRow = (i: number, p: Partial<RowIn>) => set({ rows: s.rows.map((r, k) => (k === i ? { ...r, ...p } : r)) });
  const pickStone = (id: string) => {
    const st = cfg.stones.find((x) => x.id === id);
    set({ stone: id, color: st?.colors.find((c) => c.id === s.color)?.id || st?.colors[0]?.id || '' });
  };

  const order = () => {
    if (!data.rows.length) { setErr(t('sill.need')); return; }
    saveDraft({ sill: { ...data, est: tot.known ? tot.total : null }, design: undefined, designImg: undefined, photoImg: undefined, calc: undefined });
    nav(orderPath);
  };

  const first = data.rows[0] || null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-start lg:gap-8">
      <div className="min-w-0 space-y-4">
        <div className="n-card space-y-4 p-4 sm:p-6">
          <div>
            <div className="n-label">{t('sill.stone')}</div>
            <div className={cls('grid gap-2', cfg.stones.length > 3 ? 'grid-cols-4' : 'grid-cols-3')}>
              {cfg.stones.map((x) => (
                <button key={x.id} type="button" className={cls('g-opt', x.id === s.stone && 'on')} aria-pressed={x.id === s.stone} onClick={() => pickStone(x.id)}>
                  <span className="g-swatch" style={{ background: `radial-gradient(circle at 30% 25%, ${mix(x.colors[0]?.hex || '#999999', '#ffffff', .3)}, ${x.colors[0]?.hex || '#999999'})` }} />
                  <span>{L(x)}</span>
                </button>
              ))}
            </div>
          </div>
          {stone && stone.colors.length > 0 && (
            <div>
              <div className="n-label">{t('sill.color')}{color ? `: ${L(color)}` : ''}</div>
              <div className="flex flex-wrap gap-2.5">
                {stone.colors.map((c) => (
                  <button key={c.id} type="button" onClick={() => set({ color: c.id })} aria-pressed={c.id === s.color} title={L(c)}
                    className={cls('flex items-center gap-2 rounded-full border bg-white/60 py-1.5 pl-1.5 pr-3.5 text-[14px] font-semibold transition',
                      c.id === s.color ? 'border-transparent shadow-[inset_0_0_0_2px_var(--acc)]' : 'border-white/80')}>
                    <span className="g-swatch !h-7 !w-7" style={{ background: c.hex }} />{L(c)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {cfg.edges.length > 0 && (
            <div>
              <div className="n-label">{t('sill.edge')}</div>
              <div className={cls('grid gap-2', cfg.edges.length > 3 ? 'grid-cols-4' : 'grid-cols-3')}>
                {cfg.edges.map((e) => (
                  <button key={e.id} type="button" className={cls('g-opt !min-h-[52px]', e.id === s.edge && 'on')} aria-pressed={e.id === s.edge} onClick={() => set({ edge: e.id })}>
                    <span className="text-center leading-tight">{L(e)}</span>
                    {e.price > 0 && <span className="n-muted text-[11px] font-semibold">+{money(e.price, cur, lang)}/m</span>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="n-card p-4 sm:p-6">
          <div className="n-label">{t('sill.sizes')}</div>
          <div className="space-y-3">
            {s.rows.map((r, i) => {
              const row = rows[i];
              const ok = valid(row);
              const p = ok ? rowPrice(cfg, data, row) : null;
              const wide = ok && widthBand(cfg.widths, row.w) < 0;
              return (
                <div key={i} className="rounded-[18px] border border-white/80 bg-white/45 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[13px] font-extrabold uppercase tracking-[.08em] text-[color:var(--ink2)]">{i + 1}-{t('sill.win')}</span>
                    {s.rows.length > 1 && (
                      <button type="button" className="n-icon-btn !h-8 !w-8" aria-label="×" onClick={() => set({ rows: s.rows.filter((_, k) => k !== i) })}><X size={15} /></button>
                    )}
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                    <label className="min-w-0">
                      <span className="mb-1 block text-[12.5px] font-bold text-[color:var(--ink2)]">{t('sill.len')}</span>
                      <input className="n-input !px-3 text-center" inputMode="decimal" placeholder="120" maxLength={6} value={r.l} onChange={(e) => setRow(i, { l: e.target.value.replace(/[^\d.,]/g, '') })} />
                    </label>
                    <label className="min-w-0">
                      <span className="mb-1 block text-[12.5px] font-bold text-[color:var(--ink2)]">{t('sill.wid')}</span>
                      <input className="n-input !px-3 text-center" inputMode="decimal" placeholder="30" maxLength={5} value={r.w} onChange={(e) => setRow(i, { w: e.target.value.replace(/[^\d.,]/g, '') })} />
                    </label>
                    <div>
                      <span className="mb-1 block text-[12.5px] font-bold text-[color:var(--ink2)]">{t('sill.qty')}</span>
                      <div className="g-stepper" role="group" aria-label={t('sill.qty')}>
                        <button type="button" disabled={r.q <= 1} onClick={() => setRow(i, { q: Math.max(1, r.q - 1) })} aria-label="−">−</button>
                        <b>{r.q}</b>
                        <button type="button" disabled={r.q >= 200} onClick={() => setRow(i, { q: Math.min(200, r.q + 1) })} aria-label="+">+</button>
                      </div>
                    </div>
                  </div>
                  {ok && (p
                    ? <div className="mt-2 flex justify-between gap-2 text-[13.5px]"><span className="n-muted">{t('sill.one')}: {money(p.one, cur, lang)}</span>{r.q > 1 && <b>{money(p.sum, cur, lang)}</b>}</div>
                    : anyPrice && <div className="n-muted mt-2 text-[13px]">{wide ? `${t('sill.wide')} (>${maxW} sm)` : t('calc.agreed')}</div>)}
                </div>
              );
            })}
          </div>
          {s.rows.length < 40 && (
            <button type="button" className="n-btn-soft mt-3 w-full" onClick={() => set({ rows: [...s.rows, { l: '', w: s.rows[s.rows.length - 1]?.w || '', q: 1 }] })}>
              <Plus size={17} />{t('sill.add')}
            </button>
          )}
          <details className="mt-4 rounded-[16px] bg-white/40 px-4 py-3 text-[14px]">
            <summary className="flex cursor-pointer items-center gap-2 font-bold"><Info size={16} className="n-acc" />{t('sill.howto_t')}</summary>
            <p className="n-muted mt-2 leading-snug">{t('sill.howto')}</p>
          </details>
        </div>
      </div>

      <div className="min-w-0 space-y-4 lg:sticky lg:top-24">
        <div className="n-card overflow-hidden p-3">
          <div className="rounded-[18px] bg-gradient-to-b from-white/70 to-white/30 px-2 pb-1 pt-3">
            <Preview hex={color?.hex || '#888'} row={first} edge={s.edge} lang={lang} />
          </div>
          <div className="px-2 pb-1 pt-2 text-center text-[14px] font-bold">
            {[stone && L(stone), color && L(color).toLowerCase(), edge && `${t('sill.edge').toLowerCase()}: ${L(edge).toLowerCase()}`].filter(Boolean).join(' · ')}
          </div>
        </div>

        <div className="g-total">
          <div className="min-w-0">
            <div className="text-[12px] font-bold uppercase tracking-[.12em] text-[color:var(--ink2)]">{t('calc.total')}</div>
            <div className="text-[26px] font-extrabold leading-tight sm:text-[30px]">
              {tot.total > 0 ? money(tot.total, cur, lang) : '—'}
              {tot.total > 0 && !tot.known && <span className="n-muted ml-1.5 text-[14px] font-semibold">+ {t('calc.agreed')}</span>}
            </div>
            {tot.pieces > 0 && (
              <div className="n-muted mt-1 text-[13.5px]">{t('sill.meters')}: {String(tot.meters).replace('.', ',')} m · {tot.pieces} {t('sill.pieces')}</div>
            )}
            {tot.total === 0 && <div className="n-muted mt-1 text-[13.5px] leading-snug">{t('sill.ask')}</div>}
          </div>
          {err && <div className="rounded-[14px] bg-red-50/90 px-4 py-2.5 text-[14px] font-semibold text-red-700">{err}</div>}
          <button type="button" className="n-btn w-full !min-h-[54px]" onClick={order}>{t('sill.order')}</button>
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn-ghost w-full"><Phone size={16} />{t('btn.call')}</a>}
        </div>
        <div className="flex gap-2.5 px-1 text-[13px] leading-snug text-[color:var(--ink2)]"><Truck size={16} className="n-acc mt-0.5 shrink-0" /><span>{t('sill.pickup')}</span></div>
        {(lang === 'ru' ? cfg.note_ru : cfg.note_uz) && <p className="n-muted px-1 text-[13px] leading-snug">{lang === 'ru' ? cfg.note_ru : cfg.note_uz}</p>}
      </div>
    </div>
  );
}
