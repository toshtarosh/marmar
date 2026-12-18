import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Trash2, Upload } from 'lucide-react';
import { MEDIA_BUCKET, errMsg, supabase } from '../lib/supabase';
import { cropRect, cropToBlob, kb, loadImage } from '../lib/image';
import { cls } from '../lib/format';
import type { Media } from '../lib/types';
import { Empty, Loading, Modal, useToast } from './ui';

export const FOLDERS: { key: string; label: string }[] = [
  { key: 'general', label: 'Umumiy' }, { key: 'hero', label: 'Bosh rasm' }, { key: 'product', label: 'Mahsulot' },
  { key: 'gallery', label: 'Galereya' }, { key: 'portfolio', label: 'Portfolio' }, { key: 'logo', label: 'Logo / ikonka' },
];

function rid() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}

export async function uploadMedia(blob: Blob, folder: string, size: { width?: number; height?: number }, opts: { inGallery?: boolean; replacePath?: string } = {}): Promise<Media> {
  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : blob.type === 'image/svg+xml' ? 'svg' : blob.type.includes('icon') ? 'ico' : 'jpg';
  const d = new Date();
  const path = opts.replacePath || `${folder}/${d.getFullYear()}/${rid()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: blob.type, upsert: Boolean(opts.replacePath), cacheControl: '300' });
  if (error) throw error;
  const { data: pub } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  const url = opts.replacePath ? `${pub.publicUrl}?v=${Date.now()}` : pub.publicUrl;
  if (opts.replacePath) {
    const { data, error: e2 } = await supabase.from('site_media').update({ url, width: size.width ?? null, height: size.height ?? null }).eq('path', path).select().single();
    if (e2) throw e2;
    return data as Media;
  }
  const { data, error: e2 } = await supabase.from('site_media').insert({
    path, url, folder, width: size.width ?? null, height: size.height ?? null, in_gallery: Boolean(opts.inGallery),
  }).select().single();
  if (e2) throw e2;
  return data as Media;
}

/* ------------- Kesish oynasi ------------- */
const ASPECTS: { label: string; v: number | null }[] = [
  { label: 'Asl', v: null }, { label: '1:1', v: 1 }, { label: '4:5', v: 4 / 5 }, { label: '3:4', v: 3 / 4 },
  { label: '16:9', v: 16 / 9 }, { label: '9:16', v: 9 / 16 }, { label: '3:1', v: 3 },
];

export function CropModal({ file, folder, defaultAspect = null, inGallery, replacePath, onDone, onClose }: {
  file: File; folder: string; defaultAspect?: number | null; inGallery?: boolean; replacePath?: string;
  onDone: (m: Media) => void; onClose: () => void;
}) {
  const toast = useToast();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [aspect, setAspect] = useState<number | null>(defaultAspect);
  const [zoom, setZoom] = useState(1);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(0);
  const [maxSide, setMaxSide] = useState(folder === 'logo' ? 800 : 1600);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const passthrough = /svg|icon/.test(file.type);

  useEffect(() => { if (!passthrough) loadImage(file).then(setImg).catch((e) => toast(errMsg(e), 'err')); }, [file, passthrough, toast]);

  useEffect(() => {
    if (!img || !canvas.current) return;
    const r = cropRect(img.naturalWidth, img.naturalHeight, { aspect, zoom, offsetX: ox, offsetY: oy });
    const c = canvas.current;
    const W = 520, H = Math.round(W * (r.h / r.w));
    c.width = W; c.height = Math.min(H, 640);
    const ctx = c.getContext('2d');
    ctx?.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
  }, [img, aspect, zoom, ox, oy]);

  const save = async () => {
    setBusy(true);
    try {
      let m: Media;
      if (passthrough) m = await uploadMedia(file, folder, {}, { inGallery, replacePath });
      else {
        if (!img) return;
        const { blob, width, height } = await cropToBlob(img, { aspect, zoom, offsetX: ox, offsetY: oy, maxSide, keepAlpha: folder === 'logo' });
        m = await uploadMedia(blob, folder, { width, height }, { inGallery, replacePath });
        toast(`Rasm yuklandi: ${kb(file.size)} → ${kb(blob.size)}`);
        onDone(m);
        return;
      }
      toast('Rasm yuklandi');
      onDone(m);
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  };

  return (
    <Modal open wide title={replacePath ? 'Rasmni almashtirish' : 'Rasmni kesish va yuklash'} onClose={onClose}
      footer={<><button className="a-btn-o" onClick={onClose}>Bekor</button><button className="a-btn" disabled={busy || (!img && !passthrough)} onClick={save}><Upload size={16} />{busy ? 'Yuklanmoqda…' : 'Yuklash'}</button></>}>
      {passthrough ? <p className="text-sm text-slate-600">{file.name} — bu format kesilmaydi, o'zicha yuklanadi.</p> : !img ? <Loading /> : (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="grid place-items-center rounded-xl bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-2 md:col-span-2">
            <canvas ref={canvas} className="max-h-[55vh] max-w-full rounded-lg shadow" />
          </div>
          <div className="space-y-4 text-sm">
            <div>
              <div className="a-label">Nisbat</div>
              <div className="flex flex-wrap gap-1.5">{ASPECTS.map((a) => <button key={a.label} onClick={() => { setAspect(a.v); setOx(0); setOy(0); }} className={cls('rounded-md border px-2.5 py-1 text-xs font-semibold', aspect === a.v ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300')}>{a.label}</button>)}</div>
            </div>
            <label className="block"><span className="a-label">Kattalashtirish: {zoom.toFixed(1)}x</span><input type="range" min={1} max={3} step={0.05} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="w-full" /></label>
            <label className="block"><span className="a-label">Gorizontal siljitish</span><input type="range" min={-1} max={1} step={0.01} value={ox} onChange={(e) => setOx(+e.target.value)} className="w-full" /></label>
            <label className="block"><span className="a-label">Vertikal siljitish</span><input type="range" min={-1} max={1} step={0.01} value={oy} onChange={(e) => setOy(+e.target.value)} className="w-full" /></label>
            <label className="block"><span className="a-label">Maksimal o'lcham</span>
              <select className="a-input" value={maxSide} onChange={(e) => setMaxSide(+e.target.value)}>
                <option value={800}>800 px (logo, ikonka)</option><option value={1200}>1200 px (juda tez)</option><option value={1600}>1600 px (tavsiya)</option><option value={2400}>2400 px (katta ekran)</option>
              </select>
            </label>
            <p className="text-xs text-slate-400">Asl: {img.naturalWidth}×{img.naturalHeight}, {kb(file.size)}. Rasm avtomatik siqiladi (WebP yoki JPEG) — sayt tez ochiladi.</p>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ------------- Kutubxonadan tanlash ------------- */
export function MediaPicker({ open, onClose, onPick, folder = 'general', aspect = null }: {
  open: boolean; onClose: () => void; onPick: (m: Media) => void; folder?: string; aspect?: number | null;
}) {
  const [list, setList] = useState<Media[] | null>(null);
  const [f, setF] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const inp = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    let q = supabase.from('site_media').select('*').order('created_at', { ascending: false }).limit(200);
    if (f) q = q.eq('folder', f);
    const { data } = await q;
    setList((data as Media[]) || []);
  }, [f]);

  useEffect(() => { if (open) load(); }, [open, load]);

  return (
    <>
      <Modal open={open && !file} wide title="Rasm tanlash" onClose={onClose}
        footer={<><button className="a-btn-o" onClick={onClose}>Yopish</button><button className="a-btn" onClick={() => inp.current?.click()}><ImagePlus size={16} />Yangi rasm yuklash</button></>}>
        <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto">
          <button onClick={() => setF('')} className={cls('shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold', !f ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300')}>Hammasi</button>
          {FOLDERS.map((x) => <button key={x.key} onClick={() => setF(x.key)} className={cls('shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold', f === x.key ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300')}>{x.label}</button>)}
        </div>
        {!list ? <Loading /> : !list.length ? <Empty text="Rasm yo'q — yangi rasm yuklang" /> : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {list.map((m) => (
              <button key={m.id} onClick={() => { onPick(m); onClose(); }} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                <span className="absolute inset-0 grid place-items-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/40 group-hover:opacity-100"><Check /></span>
              </button>
            ))}
          </div>
        )}
        <input ref={inp} type="file" accept="image/*" hidden onChange={(e) => { const x = e.target.files?.[0]; if (x) setFile(x); e.target.value = ''; }} />
      </Modal>
      {file && <CropModal file={file} folder={folder} defaultAspect={aspect} onClose={() => setFile(null)} onDone={(m) => { setFile(null); onPick(m); onClose(); }} />}
    </>
  );
}

/* ------------- Forma ichidagi rasm maydoni ------------- */
export function ImageField({ label, value, onChange, folder, aspect, hint }: {
  label: string; value: string | undefined; onChange: (url: string) => void; folder?: string; aspect?: number | null; hint?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="a-label">{label}</div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setOpen(true)} className="relative grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-500">
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus size={20} />}
        </button>
        <div className="flex flex-col gap-1.5">
          <button type="button" className="a-btn-o !py-1.5 text-xs" onClick={() => setOpen(true)}>{value ? 'Almashtirish' : 'Tanlash'}</button>
          {value && <button type="button" className="a-btn-danger !py-1.5 text-xs" onClick={() => onChange('')}><Trash2 size={13} />Olib tashlash</button>}
        </div>
      </div>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
      <MediaPicker open={open} onClose={() => setOpen(false)} onPick={(m) => onChange(m.url)} folder={folder} aspect={aspect} />
    </div>
  );
}
