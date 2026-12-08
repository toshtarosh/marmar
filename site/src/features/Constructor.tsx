import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Download, ImagePlus, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls } from '../lib/format';
import type { DesignData } from '../lib/types';
import {
  CH, COLORS, CW, DEFAULT_DESIGN, FONTS, PRESETS, SHAPES, STONES, canvasToBlob, designHints, drawStone, loadDesignerFonts, preparePhoto,
} from './designer';
import { saveDraft } from './orderDraft';

const KEY = 'marmar_design';

function loadSaved(): DesignData {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.v === 1) return { ...DEFAULT_DESIGN, ...v, photo: false };
  } catch { /* */ }
  return { ...DEFAULT_DESIGN };
}

function ShapeIcon({ shape }: { shape: DesignData['shape'] }) {
  const d = shape === 'arch' ? 'M5 28V11C5 2 23 2 23 11V28Z'
    : shape === 'wave' ? 'M5 28V7C11 3 15 10 23 5V28Z'
      : shape === 'slant' ? 'M5 28V9L23 4V28Z' : 'M5 28V5H23V28Z';
  return <svg viewBox="0 0 28 32" className="h-7 w-6" aria-hidden="true"><path d={d} fill="currentColor" opacity=".9" /><rect x="2" y="28" width="24" height="3" rx="1" fill="currentColor" opacity=".55" /></svg>;
}

export default function Constructor({ orderPath, compact }: { orderPath: string; compact?: boolean }) {
  const { t, lang } = useSite();
  const nav = useNavigate();
  const [d, setD] = useState<DesignData>(loadSaved);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [miniOn, setMiniOn] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const raf = useRef(0);

  const set = (p: Partial<DesignData>) => setD((x) => ({ ...x, ...p }));

  const redraw = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const c = cv.current;
      if (!c) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (c.width !== CW * dpr) { c.width = CW * dpr; c.height = CH * dpr; }
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStone(ctx, d, photo, lang);
      const m = mini.current;
      if (m) {
        const mc = m.getContext('2d');
        if (mc) { m.width = 180; m.height = 240; mc.drawImage(c, 0, 0, 180, 240); }
      }
    });
  }, [d, photo, lang]);

  useEffect(() => { redraw(); }, [redraw]);
  useEffect(() => { loadDesignerFonts().then(redraw); }, [redraw]);
  useEffect(() => {
    const tm = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* */ } }, 300);
    return () => clearTimeout(tm);
  }, [d]);

  // Ko'rinish ekrandan chiqib ketsa — burchakda kichik nusxasi chiqadi
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setMiniOn(!e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => { if (miniOn) redraw(); }, [miniOn, redraw]);

  const hints = useMemo(() => designHints(d, lang), [d, lang]);
  const photoUrl = useMemo(() => (photo ? photo.toDataURL('image/jpeg', 0.7) : ''), [photo]);

  const exportCanvas = () => {
    const off = document.createElement('canvas');
    off.width = CW; off.height = CH;
    drawStone(off.getContext('2d')!, d, photo, lang);
    return off;
  };

  const share = async () => {
    try {
      const blob = await canvasToBlob(exportCanvas());
      const file = new File([blob], 'yodgorlik.jpg', { type: 'image/jpeg' });
      const nav2 = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav2.share && nav2.canShare?.({ files: [file] })) {
        await nav2.share({ files: [file], title: d.name || 'MARMAR' });
        return;
      }
      download(blob);
    } catch { /* bekor qilindi */ }
  };
  const download = (blob: Blob) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = 'yodgorlik.jpg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  };
  const save = async () => { try { download(await canvasToBlob(exportCanvas())); } catch { /* */ } };
  const reset = () => { setD({ ...DEFAULT_DESIGN }); setPhoto(null); };

  const onPhoto = async (f: File | undefined) => {
    if (!f || !/^image\//.test(f.type)) return;
    setBusy(true);
    try { setPhoto(await preparePhoto(f)); } catch { /* */ } finally { setBusy(false); }
  };

  const order = () => {
    const off = exportCanvas();
    saveDraft({
      sill: undefined,
      design: { ...d, name: d.name.trim(), text: d.text.trim(), photo: Boolean(photo) },
      designImg: off.toDataURL('image/jpeg', 0.86),
      photoImg: photo ? photo.toDataURL('image/jpeg', 0.86) : undefined,
    });
    nav(orderPath);
  };

  const L = (o: { uz: string; ru: string }) => o[lang] || o.uz;
  const opt = (on: boolean) => cls('g-opt', on && 'on');

  return (
    <div className={cls('grid grid-cols-1 gap-5', !compact && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start lg:gap-8')}>
      <div className={cls('min-w-0', !compact && 'lg:sticky lg:top-24')}>
        <div ref={wrapRef} className="n-card overflow-hidden p-2 sm:p-3">
          <canvas ref={cv} role="img" aria-label={d.name || t('con.title')} className="block w-full rounded-[18px]" style={{ aspectRatio: '3 / 4' }} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" className="n-btn-ghost !min-h-[58px] !flex-col !gap-1 !px-1.5 !py-2 text-center !text-[12px] !leading-tight" onClick={share}><Share2 size={17} />{t('con.share')}</button>
          <button type="button" className="n-btn-ghost !min-h-[58px] !flex-col !gap-1 !px-1.5 !py-2 text-center !text-[12px] !leading-tight" onClick={save}><Download size={17} />{t('con.save')}</button>
          <button type="button" className="n-btn-ghost !min-h-[58px] !flex-col !gap-1 !px-1.5 !py-2 text-center !text-[12px] !leading-tight" onClick={reset}><RotateCcw size={17} />{t('con.reset')}</button>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <div className="n-card space-y-4 p-4 sm:p-6">
          <div>
            <label className="n-label" htmlFor="ds-name">{t('con.name')}</label>
            <input id="ds-name" className="n-input" value={d.name} maxLength={90} placeholder={t('con.name_ph')} autoComplete="off"
              onChange={(e) => set({ name: e.target.value })} translate="no" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="n-label" htmlFor="ds-born">{t('con.born')}</label>
              <input id="ds-born" className="n-input" value={d.born} maxLength={24} placeholder={t('con.date_ph')} inputMode="text" onChange={(e) => set({ born: e.target.value })} />
            </div>
            <div>
              <label className="n-label" htmlFor="ds-died">{t('con.died')}</label>
              <input id="ds-died" className="n-input" value={d.died} maxLength={24} placeholder={t('con.date_ph')} inputMode="text" onChange={(e) => set({ died: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="n-label" htmlFor="ds-text">{t('con.text')}</label>
            <textarea id="ds-text" className="n-input" rows={3} value={d.text} maxLength={320} placeholder={t('con.text_ph')} translate="no"
              onChange={(e) => set({ text: e.target.value })} />
            <div className="mt-2 text-[12px] font-bold uppercase tracking-[.12em] text-[color:var(--ink3)]">{t('con.presets')}</div>
            <div className="no-scrollbar -mx-1 mt-1.5 flex gap-2 overflow-x-auto px-1 pb-1">
              {PRESETS[lang].map((p) => (
                <button key={p} type="button" className="n-chip !min-h-[36px] !text-[13px]" dir="auto"
                  onClick={() => set({ text: d.text.trim() ? `${d.text.trim()}\n${p}` : p })}>{p}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="n-card space-y-5 p-4 sm:p-6">
          <div>
            <div className="n-label">{t('con.stone')}</div>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(STONES) as DesignData['stone'][]).map((k) => (
                <button key={k} type="button" className={opt(d.stone === k)} onClick={() => set({ stone: k, color: k === 'white' && d.color === 'silver' ? 'dark' : d.color })}>
                  <span className="g-swatch" style={{ background: `radial-gradient(circle at 30% 25%, ${STONES[k].base[0]}, ${STONES[k].base[2]})` }} />
                  <span>{L(STONES[k])}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="n-label">{t('con.shape')}</div>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(SHAPES) as DesignData['shape'][]).map((k) => (
                <button key={k} type="button" className={opt(d.shape === k)} onClick={() => set({ shape: k })}>
                  <ShapeIcon shape={k} /><span>{L(SHAPES[k])}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <div className="n-label">{t('con.font')}</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(FONTS) as DesignData['font'][]).map((k) => (
                  <button key={k} type="button" className={opt(d.font === k)} onClick={() => set({ font: k })}>
                    <span className="text-[22px] leading-none" style={{ fontFamily: FONTS[k].css, fontStyle: FONTS[k].italic ? 'italic' : 'normal', fontWeight: FONTS[k].weight }}>Aa</span>
                    <span>{L(FONTS[k])}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="n-label">{t('con.color')}</div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(COLORS) as DesignData['color'][]).map((k) => (
                  <button key={k} type="button" className={opt(d.color === k)} onClick={() => set({ color: k })}>
                    <span className="g-swatch" style={{ background: COLORS[k].swatch }} /><span>{L(COLORS[k])}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <div className="n-label">{t('con.photo')}</div>
            <div className="flex items-center gap-3">
              {photo
                ? <img src={photoUrl} alt="" className="h-16 w-14 rounded-[14px] object-cover" />
                : <span className="grid h-16 w-14 place-items-center rounded-[14px] bg-white/50 text-[color:var(--ink3)]"><ImagePlus size={20} /></span>}
              <button type="button" className="n-btn-soft !min-h-[44px]" disabled={busy} onClick={() => fileRef.current?.click()}>{t('con.photo_add')}</button>
              {photo && <button type="button" className="n-icon-btn" aria-label={t('con.photo_del')} onClick={() => setPhoto(null)}><X size={18} /></button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </div>

        {hints.length > 0 && (
          <div className="n-hint" role="status">
            <div className="flex items-center gap-2 font-bold"><AlertTriangle size={17} />{t('con.check')}</div>
            <ul className="mt-1.5 space-y-1 text-[14px]">{hints.map((h) => <li key={h}>• {h}</li>)}</ul>
          </div>
        )}
        <p className="n-muted flex items-start gap-2 text-[13px] leading-snug"><Sparkles size={15} className="n-acc mt-0.5 shrink-0" />{t('con.note')}</p>
        <button type="button" className="n-btn w-full !min-h-[56px] !text-[16px]" onClick={order}>{t('con.order')}</button>
      </div>

      {miniOn && (
        <button type="button" className={cls('g-mini', !compact && 'lg:hidden')} aria-label={t('con.title')}
          onClick={() => wrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
          <canvas ref={mini} className="block h-full w-full rounded-[12px]" />
        </button>
      )}
    </div>
  );
}
