import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, ImagePlus, RefreshCw, Trash2, Zap } from 'lucide-react';
import { MEDIA_BUCKET, errMsg, supabase } from '../lib/supabase';
import { cls } from '../lib/format';
import type { Media } from '../lib/types';
import { CropModal, FOLDERS, uploadMedia } from './media';
import { cropToBlob, kb, loadImage } from '../lib/image';
import { Empty, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

export default function MediaPage() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [tab, setTab] = useState<'gallery' | 'all'>('gallery');
  const [folder, setFolder] = useState('');
  const [list, setList] = useState<Media[] | null>(null);
  const [queue, setQueue] = useState<File[]>([]);
  const [edit, setEdit] = useState<Media | null>(null);
  const [replace, setReplace] = useState<{ m: Media; file: File } | null>(null);
  const [opt, setOpt] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const repInp = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    let q = supabase.from('site_media').select('*');
    if (tab === 'gallery') q = q.eq('in_gallery', true).order('sort').order('created_at', { ascending: false });
    else { if (folder) q = q.eq('folder', folder); q = q.order('created_at', { ascending: false }).limit(500); }
    const { data, error } = await q;
    if (error) toast(errMsg(error), 'err');
    setList((data as Media[]) || []);
  }, [tab, folder, toast]);

  useEffect(() => { load(); }, [load]);

  const patch = async (m: Media, v: Partial<Media>) => {
    const { error } = await supabase.from('site_media').update(v).eq('id', m.id);
    if (error) return toast(errMsg(error), 'err');
    setList((l) => (l || []).map((x) => (x.id === m.id ? { ...x, ...v } : x)));
  };

  const remove = async (m: Media) => {
    if (!await ask("Rasm butunlay o'chirilsinmi? Agar u saytda ishlatilayotgan bo'lsa, o'sha joyda rasm ko'rinmay qoladi.", true)) return;
    const { error } = await supabase.storage.from(MEDIA_BUCKET).remove([m.path]);
    if (error) return toast(errMsg(error), 'err');
    await supabase.from('site_media').delete().eq('id', m.id);
    setList((l) => (l || []).filter((x) => x.id !== m.id));
    toast("O'chirildi");
  };

  const move = async (i: number, d: -1 | 1) => {
    if (!list) return;
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const arr = [...list];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setList(arr);
    const res = await Promise.all(arr.map((m, k) => (m.sort !== k ? supabase.from('site_media').update({ sort: k }).eq('id', m.id) : null)));
    const e = res.find((r) => r?.error)?.error;
    if (e) toast(errMsg(e), 'err');
    setList(arr.map((m, k) => ({ ...m, sort: k })));
  };

  return (
    <div>
      <PageHeader title="Rasmlar" subtitle="Supabase Storage'da saqlanadi"
        actions={<>
          <button className="a-btn-o" onClick={() => setOpt(true)}><Zap size={16} />Rasmlarni siqish</button>
          <button className="a-btn" onClick={() => inp.current?.click()}><ImagePlus size={16} />Rasm yuklash</button>
        </>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button onClick={() => setTab('gallery')} className={cls('rounded-md px-3 py-1.5 text-xs font-semibold', tab === 'gallery' ? 'bg-slate-900 text-white' : 'text-slate-600')}>Galereya (saytda)</button>
          <button onClick={() => setTab('all')} className={cls('rounded-md px-3 py-1.5 text-xs font-semibold', tab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600')}>Barcha rasmlar</button>
        </div>
        {tab === 'all' && (
          <select className="a-input !w-auto" value={folder} onChange={(e) => setFolder(e.target.value)}>
            <option value="">Barcha papkalar</option>
            {FOLDERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
        )}
        <button className="a-btn-o ml-auto !px-2.5" onClick={load} aria-label="Yangilash"><RefreshCw size={16} /></button>
      </div>

      {!list ? <Loading /> : !list.length ? (
        <div className="a-card"><Empty text={tab === 'gallery' ? "Galereyada rasm yo'q. Rasm yuklang — u avtomatik galereyaga qo'shiladi." : "Rasm yo'q"} /></div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((m, i) => (
            <div key={m.id} className="a-card group !p-0 overflow-hidden">
              <button onClick={() => setEdit(m)} className="block aspect-square w-full overflow-hidden bg-slate-100">
                <img src={m.url} alt={m.alt_uz} loading="lazy" className="h-full w-full object-cover" />
              </button>
              <div className="flex items-center justify-between gap-1 p-2">
                {tab === 'gallery' ? (
                  <div className="flex gap-1">
                    <button className="a-btn-o !p-1.5" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Oldinga"><ArrowUp size={14} /></button>
                    <button className="a-btn-o !p-1.5" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Orqaga"><ArrowDown size={14} /></button>
                  </div>
                ) : <span className="truncate text-[11px] text-slate-400">{FOLDERS.find((f) => f.key === m.folder)?.label}{m.width ? ` · ${m.width}×${m.height}` : ''}</span>}
                <button className="a-btn-danger !p-1.5" onClick={() => remove(m)} aria-label="O'chirish"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <input ref={inp} type="file" accept="image/*" multiple hidden onChange={(e) => { setQueue(Array.from(e.target.files || [])); e.target.value = ''; }} />
      {queue[0] && (
        <CropModal key={queue[0].name + queue.length} file={queue[0]} folder={tab === 'gallery' ? 'gallery' : folder || 'general'} inGallery={tab === 'gallery'}
          onClose={() => setQueue((q) => q.slice(1))}
          onDone={(m) => { setList((l) => [m, ...(l || [])]); setQueue((q) => q.slice(1)); }} />
      )}

      {edit && (
        <Modal open title="Rasm ma'lumotlari" onClose={() => setEdit(null)}
          footer={<button className="a-btn" onClick={() => setEdit(null)}>Tayyor</button>}>
          <img src={edit.url} alt="" className="mb-4 max-h-64 w-full rounded-lg object-contain" />
          <div className="space-y-3">
            <div><label className="a-label">Tavsif (O'zbekcha)</label><input className="a-input" defaultValue={edit.alt_uz} onBlur={(e) => patch(edit, { alt_uz: e.target.value })} /></div>
            <div><label className="a-label">Tavsif (Ruscha)</label><input className="a-input" defaultValue={edit.alt_ru} onBlur={(e) => patch(edit, { alt_ru: e.target.value })} /></div>
            <Toggle checked={(list || []).find((x) => x.id === edit.id)?.in_gallery ?? edit.in_gallery} onChange={(v) => patch(edit, { in_gallery: v })} label="Saytdagi galereyada ko'rsatish" />
            <div className="flex flex-wrap gap-2 pt-2">
              <button className="a-btn-o" onClick={() => { navigator.clipboard?.writeText(edit.url); toast('Havola nusxalandi'); }}><Copy size={15} />Havolani nusxalash</button>
              <button className="a-btn-o" onClick={() => repInp.current?.click()}><RefreshCw size={15} />Rasmni almashtirish</button>
            </div>
            <p className="text-xs text-slate-400">Almashtirilganda rasm saytdagi barcha joylarda yangilanadi (bir necha daqiqada).</p>
          </div>
          <input ref={repInp} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setReplace({ m: edit, file: f }); e.target.value = ''; }} />
        </Modal>
      )}
      {replace && (
        <CropModal file={replace.file} folder={replace.m.folder} replacePath={replace.m.path} onClose={() => setReplace(null)}
          onDone={(m) => { setList((l) => (l || []).map((x) => (x.id === m.id ? m : x))); setReplace(null); setEdit(null); }} />
      )}
      {opt && <OptimizeModal onClose={() => { setOpt(false); load(); }} />}
      {node}
    </div>
  );
}


/* ------------- Mavjud rasmlarni siqish (sayt tezroq ochilishi uchun) ------------- */
function OptimizeModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [state, setState] = useState<'idle' | 'run' | 'done'>('idle');
  const [log, setLog] = useState<{ name: string; from: number; to: number; skip?: string }[]>([]);
  const [prog, setProg] = useState({ i: 0, n: 0 });
  const saved = log.reduce((a, x) => a + (x.skip ? 0 : x.from - x.to), 0);

  const run = async () => {
    setState('run'); setLog([]);
    const { data, error } = await supabase.from('site_media').select('*').order('created_at');
    if (error) { toast(errMsg(error), 'err'); setState('idle'); return; }
    const list = (data as Media[]) || [];
    setProg({ i: 0, n: list.length });
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      setProg({ i: i + 1, n: list.length });
      const name = m.path.split('/').pop() || m.path;
      try {
        if (/\.(svg|ico)$/i.test(m.path)) { setLog((l) => [...l, { name, from: 0, to: 0, skip: 'vektor' }]); continue; }
        const res = await fetch(m.url.split('?')[0] + '?t=' + Date.now(), { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        const img = await loadImage(blob);
        const big = Math.max(img.naturalWidth, img.naturalHeight);
        const logo = m.folder === 'logo';
        const max = logo ? 800 : 1600;
        if (blob.size < 280_000 && big <= max) { setLog((l) => [...l, { name, from: blob.size, to: blob.size, skip: 'yaxshi' }]); continue; }
        const out = await cropToBlob(img, { aspect: null, zoom: 1, offsetX: 0, offsetY: 0, maxSide: max, quality: 0.82, keepAlpha: logo });
        if (out.blob.size > blob.size * 0.85) { setLog((l) => [...l, { name, from: blob.size, to: blob.size, skip: 'kichik' }]); continue; }
        await uploadMedia(out.blob, m.folder, { width: out.width, height: out.height }, { replacePath: m.path });
        setLog((l) => [...l, { name, from: blob.size, to: out.blob.size }]);
      } catch (e) {
        setLog((l) => [...l, { name, from: 0, to: 0, skip: 'xato: ' + errMsg(e) }]);
      }
    }
    setState('done');
  };

  return (
    <Modal open title="Rasmlarni siqish" onClose={state === 'run' ? () => {} : onClose}
      footer={state === 'run' ? <span className="text-sm text-slate-500">Ishlanmoqda… {prog.i} / {prog.n}</span>
        : <><button className="a-btn-o" onClick={onClose}>Yopish</button>{state === 'idle' && <button className="a-btn" onClick={run}><Zap size={16} />Boshlash</button>}</>}>
      <p className="text-sm text-slate-600">Yuklangan katta rasmlar 1600 px gacha kichraytirilib, WebP/JPEG formatda qayta saqlanadi. Havolalar o'zgarmaydi — sayt va ilovadagi rasmlar o'z joyida qoladi, faqat tezroq ochiladi.</p>
      {log.length > 0 && (
        <div className="mt-4 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 text-sm">
          {log.map((x, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="truncate text-slate-700">{x.name}</span>
              <span className={cls('shrink-0 whitespace-nowrap', x.skip ? 'text-slate-400' : 'font-semibold text-emerald-700')}>
                {x.skip ? (x.skip === 'yaxshi' ? `${kb(x.from)} · yaxshi` : x.skip === 'kichik' ? `${kb(x.from)} · o'zgarmadi` : x.skip) : `${kb(x.from)} → ${kb(x.to)}`}
              </span>
            </div>
          ))}
        </div>
      )}
      {state === 'done' && <p className="mt-3 text-sm font-semibold text-slate-900">Tayyor. Tejaldi: {kb(saved)}.</p>}
    </Modal>
  );
}
