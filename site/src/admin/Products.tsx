import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, EyeOff, FolderCog, Gem, ImagePlus, Pencil, Percent, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls, money } from '../lib/format';
import { PRODUCT_TYPES, type Category, type Product } from '../lib/types';
import { MediaPicker } from './media';
import { Empty, Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

type Draft = Omit<Product, 'id' | 'created_at' | 'updated_at'> & { id?: string };

const blank = (cat: string | null, sort: number): Draft => ({
  category_id: cat, name_uz: '', name_ru: '', desc_uz: '', desc_ru: '', price: null, images: [], visible: true, featured: false, types: [], sort,
});

export default function Products() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [list, setList] = useState<Product[] | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const load = useCallback(async () => {
    const [p, c] = await Promise.all([
      supabase.from('site_products').select('*').order('sort').order('created_at', { ascending: false }),
      supabase.from('site_categories').select('*').order('sort'),
    ]);
    if (p.error) toast(errMsg(p.error), 'err');
    setList(((p.data as Product[]) || []).map((x) => ({ ...x, images: Array.isArray(x.images) ? x.images : [] })));
    setCats((c.data as Category[]) || []);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const shown = (list || []).filter((p) => (!cat || p.category_id === cat) && (!q || (p.name_uz + ' ' + p.name_ru).toLowerCase().includes(q.toLowerCase())));

  const patch = async (p: Product, v: Partial<Product>) => {
    setList((l) => (l || []).map((x) => (x.id === p.id ? { ...x, ...v } : x)));
    const { error } = await supabase.from('site_products').update(v).eq('id', p.id);
    if (error) { toast(errMsg(error), 'err'); load(); }
  };

  const move = async (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= shown.length || !list) return;
    // to'liq ro'yxatda ikkalasini almashtirib, tartib raqamlarini 0..n qilib yozamiz
    const arr = [...list];
    const ia = arr.findIndex((x) => x.id === shown[i].id), ib = arr.findIndex((x) => x.id === shown[j].id);
    [arr[ia], arr[ib]] = [arr[ib], arr[ia]];
    const changed = arr.map((x, k) => ({ x, k })).filter(({ x, k }) => x.sort !== k);
    setList(arr.map((x, k) => ({ ...x, sort: k })));
    const res = await Promise.all(changed.map(({ x, k }) => supabase.from('site_products').update({ sort: k }).eq('id', x.id)));
    const e = res.find((r) => r.error)?.error;
    if (e) { toast(errMsg(e), 'err'); load(); }
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.name_uz.trim()) return toast("O'zbekcha nomini kiriting", 'err');
    const { id, ...rest } = draft;
    const row = { ...rest, name_uz: rest.name_uz.trim(), name_ru: rest.name_ru.trim(), price: rest.price === null || Number.isNaN(rest.price) ? null : rest.price };
    const { error } = id ? await supabase.from('site_products').update(row).eq('id', id) : await supabase.from('site_products').insert(row);
    if (error) return toast(errMsg(error), 'err');
    toast('Saqlandi'); setDraft(null); load();
  };

  const remove = async (p: Product) => {
    if (!await ask(`"${p.name_uz}" o'chirilsinmi? Buni qaytarib bo'lmaydi. (Vaqtincha yashirish uchun ko'z belgisidan foydalaning.)`, true)) return;
    const { error } = await supabase.from('site_products').delete().eq('id', p.id);
    if (error) return toast(errMsg(error), 'err');
    toast("O'chirildi"); load();
  };

  return (
    <div>
      <PageHeader title="Mahsulotlar" subtitle={list ? `${list.length} ta mahsulot` : ''}
        actions={<>
          <button className="a-btn-o" onClick={() => setCatsOpen(true)}><FolderCog size={16} />Kategoriyalar</button>
          <button className="a-btn-o" onClick={() => setBulkOpen(true)}><Percent size={16} />Narxlarni o'zgartirish</button>
          <button className="a-btn" onClick={() => setDraft(blank(cat || cats[0]?.id || null, (list?.length || 0)))}><Plus size={16} />Yangi mahsulot</button>
        </>} />

      <div className="a-card !p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <select className="a-input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Barcha kategoriyalar</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name_uz}</option>)}
          </select>
          <div className="relative ml-auto w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="a-input !pl-9" placeholder="Qidirish…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {!list ? <Loading /> : !shown.length ? <Empty text="Mahsulot yo'q. “Yangi mahsulot” tugmasini bosing." icon={<Gem size={28} />} /> : (
          <div className="divide-y divide-slate-100">
            {shown.map((p, i) => (
              <div key={p.id} className={cls('flex items-center gap-3 p-3', !p.visible && 'opacity-60')}>
                <div className="flex flex-col gap-0.5">
                  <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Yuqoriga"><ArrowUp size={14} /></button>
                  <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === shown.length - 1} onClick={() => move(i, 1)} aria-label="Pastga"><ArrowDown size={14} /></button>
                </div>
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.images[0] ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300"><Gem size={20} /></div>}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-slate-900">{p.name_uz}</div>
                  <div className="truncate text-xs text-slate-500">{cats.find((c) => c.id === p.category_id)?.name_uz || '—'} · {p.price ? money(p.price) : 'Narxi kelishiladi'} · {p.images.length} rasm</div>
                </div>
                <button title="Tavsiya etilgan" onClick={() => patch(p, { featured: !p.featured })} className={cls('rounded-lg p-2', p.featured ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500')}><Star size={18} fill={p.featured ? 'currentColor' : 'none'} /></button>
                <button title={p.visible ? 'Saytda ko\'rinadi' : 'Yashirilgan'} onClick={() => patch(p, { visible: !p.visible })} className={cls('rounded-lg p-2', p.visible ? 'text-emerald-600' : 'text-slate-400')}>{p.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setDraft({ ...p })} aria-label="Tahrirlash"><Pencil size={17} /></button>
                <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => remove(p)} aria-label="O'chirish"><Trash2 size={17} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      {draft && <ProductForm draft={draft} setDraft={setDraft} cats={cats} onSave={save} />}
      {catsOpen && <CategoriesModal cats={cats} onClose={() => { setCatsOpen(false); load(); }} />}
      {bulkOpen && <BulkPriceModal list={list || []} cats={cats} defaultCat={cat} onClose={(changed) => { setBulkOpen(false); if (changed) load(); }} />}
      {node}
    </div>
  );
}

function ProductForm({ draft, setDraft, cats, onSave }: { draft: Draft; setDraft: (d: Draft | null) => void; cats: Category[]; onSave: () => void }) {
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (v: Partial<Draft>) => setDraft({ ...draft, ...v });
  const moveImg = (i: number, d: -1 | 1) => {
    const a = [...draft.images]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; set({ images: a });
  };
  return (
    <Modal open wide title={draft.id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'} onClose={() => setDraft(null)}
      footer={<><button className="a-btn-o" onClick={() => setDraft(null)}>Bekor</button><button className="a-btn" disabled={busy} onClick={async () => { setBusy(true); await onSave(); setBusy(false); }}>Saqlash</button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nomi (O'zbekcha) *"><input className="a-input" value={draft.name_uz} onChange={(e) => set({ name_uz: e.target.value })} /></Field>
        <Field label="Nomi (Ruscha)"><input className="a-input" value={draft.name_ru} onChange={(e) => set({ name_ru: e.target.value })} /></Field>
        <Field label="Tavsif (O'zbekcha)"><textarea className="a-input min-h-[100px]" value={draft.desc_uz} onChange={(e) => set({ desc_uz: e.target.value })} /></Field>
        <Field label="Tavsif (Ruscha)"><textarea className="a-input min-h-[100px]" value={draft.desc_ru} onChange={(e) => set({ desc_ru: e.target.value })} /></Field>
        <Field label="Kategoriya">
          <select className="a-input" value={draft.category_id || ''} onChange={(e) => set({ category_id: e.target.value || null })}>
            <option value="">— Kategoriyasiz —</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name_uz}</option>)}
          </select>
        </Field>
        <Field label="Narxi (so'm)" hint="Bo'sh qoldirilsa saytda “Narxi kelishiladi” deb chiqadi">
          <input className="a-input" inputMode="numeric" value={draft.price ?? ''} placeholder="Masalan: 4500000"
            onChange={(e) => { const v = e.target.value.replace(/[^\d]/g, ''); set({ price: v ? Number(v) : null }); }} />
        </Field>
      </div>
      <div className="mt-4">
        <div className="a-label">Rasmlar (birinchisi asosiy)</div>
        <div className="flex flex-wrap gap-2">
          {draft.images.map((u, i) => (
            <div key={u + i} className="relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200">
              <img src={u} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-0.5">
                <button className="p-0.5 text-white disabled:opacity-30" disabled={i === 0} onClick={() => moveImg(i, -1)} aria-label="Chapga"><ArrowLeft size={14} /></button>
                <button className="p-0.5 text-white" onClick={() => set({ images: draft.images.filter((_, j) => j !== i) })} aria-label="Olib tashlash"><X size={14} /></button>
                <button className="p-0.5 text-white disabled:opacity-30" disabled={i === draft.images.length - 1} onClick={() => moveImg(i, 1)} aria-label="O'ngga"><ArrowRight size={14} /></button>
              </div>
            </div>
          ))}
          <button onClick={() => setPick(true)} className="grid h-24 w-24 place-items-center rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-slate-500"><ImagePlus /></button>
        </div>
      </div>
      <div className="mt-4">
        <div className="a-label">Turi (katalogdagi filtr uchun, bir nechtasini tanlash mumkin)</div>
        <div className="flex flex-wrap gap-2">
          {PRODUCT_TYPES.map((ty) => {
            const on = (draft.types || []).includes(ty.id);
            return (
              <button key={ty.id} type="button" onClick={() => set({ types: on ? (draft.types || []).filter((x) => x !== ty.id) : [...(draft.types || []), ty.id] })}
                className={cls('rounded-full border px-3 py-1.5 text-sm font-semibold', on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-700')}>
                {ty.uz}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-6">
        <Toggle checked={draft.visible} onChange={(v) => set({ visible: v })} label="Saytda ko'rsatish" />
        <Toggle checked={draft.featured} onChange={(v) => set({ featured: v })} label="Tavsiya etilgan" />
      </div>
      <MediaPicker open={pick} onClose={() => setPick(false)} folder="product" aspect={4 / 5} onPick={(m) => setDraft({ ...draft, images: [...draft.images, m.url] })} />
    </Modal>
  );
}

const SEO_KEYS = ['seo_title_uz', 'seo_title_ru', 'seo_desc_uz', 'seo_desc_ru', 'intro_uz', 'intro_ru'] as const;

function CategoriesModal({ cats, onClose }: { cats: Category[]; onClose: () => void }) {
  const toast = useToast();
  const [rows, setRows] = useState<Category[]>(cats);
  const [busy, setBusy] = useState(false);
  const [seoOpen, setSeoOpen] = useState('');
  const setRow = (i: number, v: Partial<Category>) => setRows(rows.map((x, j) => (j === i ? { ...x, ...v } : x)));
  const save = async () => {
    setBusy(true);
    for (const [i, c] of rows.entries()) {
      const row = {
        slug: c.slug, name_uz: c.name_uz, name_ru: c.name_ru, visible: c.visible, sort: i + 1,
        ...Object.fromEntries(SEO_KEYS.map((k) => [k, String(c[k] || '').trim()])),
      };
      const { error } = c.id.startsWith('new-') ? await supabase.from('site_categories').insert(row) : await supabase.from('site_categories').update(row).eq('id', c.id);
      if (error) { setBusy(false); return toast(errMsg(error), 'err'); }
    }
    setBusy(false); toast('Kategoriyalar saqlandi'); onClose();
  };
  return (
    <Modal open wide title="Kategoriyalar" onClose={onClose}
      footer={<><button className="a-btn-o" onClick={() => setRows([...rows, { id: 'new-' + Date.now(), slug: 'cat-' + Date.now().toString(36), name_uz: '', name_ru: '', sort: rows.length + 1, visible: true }])}><Plus size={15} />Qo'shish</button><button className="a-btn" disabled={busy} onClick={save}>Saqlash</button></>}>
      <div className="space-y-2">
        {rows.map((c, i) => (
          <div key={c.id} className="rounded-lg border border-slate-100 p-2">
            <div className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2 sm:grid-cols-[1fr_1fr_140px_auto_auto]">
              <input className="a-input" placeholder="O'zbekcha" value={c.name_uz} onChange={(e) => setRow(i, { name_uz: e.target.value })} />
              <input className="a-input" placeholder="Ruscha" value={c.name_ru} onChange={(e) => setRow(i, { name_ru: e.target.value })} />
              <input className="a-input hidden sm:block" placeholder="slug" value={c.slug}
                title={c.id.startsWith('new-') ? '' : "Diqqat: mavjud toifaning slug'ini o'zgartirmang — ombor (ustaxona) sinxroni unga bog'langan"}
                onChange={(e) => setRow(i, { slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} />
              <button type="button" onClick={() => setSeoOpen(seoOpen === c.id ? '' : c.id)}
                className={cls('rounded-md border px-2 py-1.5 text-xs font-semibold', seoOpen === c.id ? 'border-slate-900 bg-slate-900 text-white' : SEO_KEYS.some((k) => c[k]) ? 'border-emerald-300 text-emerald-700' : 'border-slate-300 text-slate-600')}>SEO</button>
              <Toggle checked={c.visible} onChange={(v) => setRow(i, { visible: v })} />
            </div>
            {seoOpen === c.id && (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <Field label="Sarlavha — title (o'zbekcha)" hint={`${(c.seo_title_uz || '').length}/60. Bo'sh — “${c.name_uz} — katalog | MARMAR”`}>
                  <input className="a-input" maxLength={80} value={c.seo_title_uz || ''} onChange={(e) => setRow(i, { seo_title_uz: e.target.value })} />
                </Field>
                <Field label="Sarlavha — title (ruscha)" hint={`${(c.seo_title_ru || '').length}/60`}>
                  <input className="a-input" maxLength={80} value={c.seo_title_ru || ''} onChange={(e) => setRow(i, { seo_title_ru: e.target.value })} />
                </Field>
                <Field label="Izoh — description (o'zbekcha)" hint={`${(c.seo_desc_uz || '').length}/160`}>
                  <textarea className="a-input min-h-[64px]" maxLength={200} value={c.seo_desc_uz || ''} onChange={(e) => setRow(i, { seo_desc_uz: e.target.value })} />
                </Field>
                <Field label="Izoh — description (ruscha)" hint={`${(c.seo_desc_ru || '').length}/160`}>
                  <textarea className="a-input min-h-[64px]" maxLength={200} value={c.seo_desc_ru || ''} onChange={(e) => setRow(i, { seo_desc_ru: e.target.value })} />
                </Field>
                <Field label="Kirish matni (o'zbekcha)" hint="Toifa sahifasida sarlavha ostida chiqadi. Faqat real ma'lumot: material, ishlov, o'lchamlar">
                  <textarea className="a-input min-h-[90px]" maxLength={1500} value={c.intro_uz || ''} onChange={(e) => setRow(i, { intro_uz: e.target.value })} />
                </Field>
                <Field label="Kirish matni (ruscha)">
                  <textarea className="a-input min-h-[90px]" maxLength={1500} value={c.intro_ru || ''} onChange={(e) => setRow(i, { intro_ru: e.target.value })} />
                </Field>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-400">Kategoriyani yashirsangiz, uning mahsulotlari katalogda kategoriyasiz ko'rinadi. Slug — havola uchun lotin nom (masalan: granite); mavjud toifaning slug'ini o'zgartirmang — ombor sinxroni unga bog'langan. “SEO” — toifa sahifasining Google/Yandex'dagi sarlavhasi, izohi va kirish matni (bo'sh bo'lsa standart matn).</p>
    </Modal>
  );
}


/* ------------- Narxlarni ommaviy o'zgartirish ------------- */
function BulkPriceModal({ list, cats, defaultCat, onClose }: { list: Product[]; cats: Category[]; defaultCat: string; onClose: (changed: boolean) => void }) {
  const toast = useToast();
  const [cat, setCat] = useState(defaultCat);
  const [pct, setPct] = useState('10');
  const [round, setRound] = useState(1000);
  const [busy, setBusy] = useState(false);
  const p = Number(pct.replace(',', '.'));
  const valid = Number.isFinite(p) && p !== 0 && p >= -90 && p <= 500;
  const calc = (price: number) => Math.max(0, Math.round((price * (1 + p / 100)) / round) * round);
  const affected = list.filter((x) => x.price !== null && (!cat || x.category_id === cat));
  const apply = async () => {
    if (!valid || !affected.length) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('site_bulk_price', { p_category: cat || null, p_percent: p, p_round: round });
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast(`${data} ta mahsulot narxi yangilandi`);
    onClose(true);
  };
  return (
    <Modal open title="Narxlarni ommaviy o'zgartirish" onClose={() => onClose(false)}
      footer={<><button className="a-btn-o" onClick={() => onClose(false)}>Bekor</button><button className="a-btn" disabled={!valid || !affected.length || busy} onClick={apply}>{busy ? 'Saqlanmoqda…' : `${affected.length} ta narxni o'zgartirish`}</button></>}>
      <div className="space-y-4">
        <Field label="Qaysi mahsulotlar">
          <select className="a-input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">Barcha kategoriyalar</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name_uz}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="O'zgarish, %" hint="Oshirish: 10 · Kamaytirish: -5">
            <input className="a-input" inputMode="decimal" value={pct} onChange={(e) => setPct(e.target.value)} />
          </Field>
          <Field label="Yaxlitlash">
            <select className="a-input" value={round} onChange={(e) => setRound(Number(e.target.value))}>
              <option value={1000}>1 000 so'mgacha</option><option value={10000}>10 000 so'mgacha</option><option value={100000}>100 000 so'mgacha</option><option value={1}>Yaxlitlamasdan</option>
            </select>
          </Field>
        </div>
        <div className="rounded-xl border border-slate-200">
          <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">Oldindan ko'rish ({affected.length} ta narxi bor mahsulot)</div>
          {!affected.length ? <p className="p-3 text-sm text-slate-500">Narxi ko'rsatilgan mahsulot yo'q.</p> : (
            <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
              {affected.slice(0, 30).map((x) => (
                <div key={x.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className="truncate">{x.name_uz}</span>
                  <span className="shrink-0 whitespace-nowrap text-slate-500">{money(x.price)} → <b className={valid ? (p > 0 ? 'text-emerald-700' : 'text-red-600') : ''}>{valid ? money(calc(Number(x.price))) : '—'}</b></span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
