// Portfolio: ustaxona bajargan real ishlar (sayt: bosh sahifadagi 4-bo'lim va /portfolio sahifasi).
// Har bir ish: foto(lar), nomi, materiali, o'lchami, dizayni, bajarilgan hududi va rasm tavsifi (ALT).
// Yozish huquqi — "Mahsulotlar" ruxsati bor administratorlarda (bazadagi RLS: site_can('products')).
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, EyeOff, Images, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls } from '../lib/format';
import type { PortfolioItem, Product } from '../lib/types';
import { MediaPicker } from './media';
import { Empty, Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

type Draft = Omit<PortfolioItem, 'id' | 'created_at' | 'updated_at'> & { id?: string };
const blank = (sort: number): Draft => ({
  title_uz: '', title_ru: '', material_uz: '', material_ru: '', size: '', design_uz: '', design_ru: '',
  region_uz: '', region_ru: '', images: [], alt_uz: '', alt_ru: '', product_id: null, visible: true, sort,
});
const TEXT_KEYS = ['title_uz', 'title_ru', 'material_uz', 'material_ru', 'size', 'design_uz', 'design_ru', 'region_uz', 'region_ru', 'alt_uz', 'alt_ru'] as const;

export default function PortfolioAdmin() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [list, setList] = useState<PortfolioItem[] | null>(null);
  const [prods, setProds] = useState<Pick<Product, 'id' | 'name_uz'>[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    const [p, pr] = await Promise.all([
      supabase.from('site_portfolio').select('*').order('sort').order('created_at', { ascending: false }),
      supabase.from('site_products').select('id,name_uz').order('sort'),
    ]);
    if (p.error) toast(errMsg(p.error), 'err');
    setList(((p.data as PortfolioItem[]) || []).map((x) => ({ ...x, images: Array.isArray(x.images) ? x.images : [] })));
    setProds((pr.data as Pick<Product, 'id' | 'name_uz'>[]) || []);
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const patch = async (it: PortfolioItem, v: Partial<PortfolioItem>) => {
    setList((l) => (l || []).map((x) => (x.id === it.id ? { ...x, ...v } : x)));
    const { error } = await supabase.from('site_portfolio').update(v).eq('id', it.id);
    if (error) { toast(errMsg(error), 'err'); load(); }
  };

  const move = async (i: number, d: -1 | 1) => {
    if (!list) return;
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const arr = [...list];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    const changed = arr.map((x, k) => ({ x, k })).filter(({ x, k }) => x.sort !== k);
    setList(arr.map((x, k) => ({ ...x, sort: k })));
    const res = await Promise.all(changed.map(({ x, k }) => supabase.from('site_portfolio').update({ sort: k }).eq('id', x.id)));
    const e = res.find((r) => r.error)?.error;
    if (e) { toast(errMsg(e), 'err'); load(); }
  };

  const save = async () => {
    if (!draft) return false;
    if (!draft.title_uz.trim()) { toast("O'zbekcha nomini kiriting", 'err'); return false; }
    if (!draft.images.length) { toast('Kamida bitta foto qo\'shing', 'err'); return false; }
    const { id, ...rest } = draft;
    const row = { ...rest };
    for (const k of TEXT_KEYS) row[k] = String(row[k] || '').trim();
    const { error } = id ? await supabase.from('site_portfolio').update(row).eq('id', id) : await supabase.from('site_portfolio').insert(row);
    if (error) { toast(errMsg(error), 'err'); return false; }
    toast(row.visible ? "Saqlandi va saytda ko'rinadi" : 'Saqlandi (saytda yashirin)');
    setDraft(null); load();
    return true;
  };

  const remove = async (it: PortfolioItem) => {
    if (!await ask(`"${it.title_uz}" o'chirilsinmi? (Vaqtincha yashirish uchun ko'z belgisidan foydalaning.) Rasmlar "Rasmlar" bo'limida qoladi.`, true)) return;
    const { error } = await supabase.from('site_portfolio').delete().eq('id', it.id);
    if (error) return toast(errMsg(error), 'err');
    toast("O'chirildi"); load();
  };

  return (
    <div>
      <PageHeader title="Portfolio — bajarilgan ishlar" subtitle="Bosh sahifadagi “Tayyorlangan ishlar” bo'limi va /portfolio sahifasi"
        actions={<button className="a-btn" onClick={() => setDraft(blank(list?.length || 0))}><Plus size={16} />Yangi ish</button>} />
      <Rules />
      <div className="a-card !p-0">
        {!list ? <Loading /> : !list.length ? <Empty text="Hali ish qo'shilmagan. Bo'lim saytda ish qo'shilgandan keyin ko'rinadi." icon={<Images size={28} />} /> : (
          <div className="divide-y divide-slate-100">
            {list.map((it, i) => (
              <div key={it.id} className={cls('flex items-center gap-3 p-3', !it.visible && 'opacity-60')}>
                <div className="flex flex-col gap-0.5">
                  <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Yuqoriga"><ArrowUp size={14} /></button>
                  <button className="rounded p-0.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Pastga"><ArrowDown size={14} /></button>
                </div>
                <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {it.images[0] ? <img src={it.images[0]} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300"><Images size={20} /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-slate-900">{it.title_uz}</div>
                  <div className="truncate text-xs text-slate-500">
                    {[it.material_uz, it.size, it.region_uz].filter(Boolean).join(' · ') || '—'} · {it.images.length} foto{!it.title_ru ? ' · ruscha nomi yo\'q' : ''}{!it.alt_uz ? ' · ALT yo\'q' : ''}
                  </div>
                </div>
                <button title={it.visible ? "Saytda ko'rinadi" : 'Yashirilgan'} onClick={() => patch(it, { visible: !it.visible })} className={cls('rounded-lg p-2', it.visible ? 'text-emerald-600' : 'text-slate-400')}>{it.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setDraft({ ...it })} aria-label="Tahrirlash"><Pencil size={17} /></button>
                <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => remove(it)} aria-label="O'chirish"><Trash2 size={17} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
      {draft && <PortfolioForm draft={draft} setDraft={setDraft} prods={prods} onSave={save} />}
      {node}
    </div>
  );
}

/** Foto qoidalari: marhumning ismi va yuzi ko'rinmasin; faqat real ishlar */
function Rules() {
  return (
    <div className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <div>
        <b>Faqat ustaxona bajargan real ishlar.</b> Fotoda marhumning ismi, sanalari va portreti o'qilmasin — yozuvsiz bosqichda suratga oling
        yoki rasmni yuklashdan oldin o'sha joylarni xiralashtiring. Oila roziligisiz shaxsiy ma'lumot joylanmaydi.
      </div>
    </div>
  );
}

function PortfolioForm({ draft, setDraft, prods, onSave }: {
  draft: Draft; setDraft: (d: Draft | null) => void; prods: Pick<Product, 'id' | 'name_uz'>[]; onSave: () => Promise<boolean>;
}) {
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (v: Partial<Draft>) => setDraft({ ...draft, ...v });
  const moveImg = (i: number, d: -1 | 1) => {
    const a = [...draft.images]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; set({ images: a });
  };
  const inp = (k: (typeof TEXT_KEYS)[number], ph?: string, max = 140) => (
    <input className="a-input" value={draft[k]} maxLength={max} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<Draft>)} />
  );
  return (
    <Modal open wide title={draft.id ? 'Ishni tahrirlash' : 'Yangi ish'} onClose={() => setDraft(null)}
      footer={<><button className="a-btn-o" onClick={() => setDraft(null)}>Bekor</button><button className="a-btn" disabled={busy} onClick={async () => { setBusy(true); await onSave(); setBusy(false); }}>Saqlash</button></>}>
      <div>
        <div className="a-label">Fotolar * (birinchisi kartada chiqadi; 4:3, kamida 1200 px)</div>
        <div className="flex flex-wrap gap-2">
          {draft.images.map((u, i) => (
            <div key={u + i} className="relative h-24 w-32 overflow-hidden rounded-lg border border-slate-200">
              <img src={u} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-0.5">
                <button className="p-0.5 text-white disabled:opacity-30" disabled={i === 0} onClick={() => moveImg(i, -1)} aria-label="Chapga"><ArrowLeft size={14} /></button>
                <button className="p-0.5 text-white" onClick={() => set({ images: draft.images.filter((_, j) => j !== i) })} aria-label="Olib tashlash"><X size={14} /></button>
                <button className="p-0.5 text-white disabled:opacity-30" disabled={i === draft.images.length - 1} onClick={() => moveImg(i, 1)} aria-label="O'ngga"><ArrowRight size={14} /></button>
              </div>
            </div>
          ))}
          <button onClick={() => setPick(true)} className="grid h-24 w-32 place-items-center rounded-lg border border-dashed border-slate-300 text-slate-400 hover:border-slate-500"><ImagePlus /></button>
        </div>
        <p className="mt-1 text-xs text-slate-400">Ism, sana va portret ko'rinmasin (yoki xiralashtirilgan bo'lsin).</p>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Ish nomi (o'zbekcha) *">{inp('title_uz', 'Masalan: Qora granitdan vertikal yodgorlik')}</Field>
        <Field label="Ish nomi (ruscha)">{inp('title_ru', 'Например: Вертикальный памятник из чёрного гранита')}</Field>
        <Field label="Material (o'zbekcha)">{inp('material_uz', 'Masalan: qora granit')}</Field>
        <Field label="Material (ruscha)">{inp('material_ru', 'Например: чёрный гранит')}</Field>
        <Field label="O'lchami" hint="Masalan: 120×60×8 sm">{inp('size', '', 60)}</Field>
        <Field label="Shunga o'xshash mahsulot (ixtiyoriy)" hint="Tanlansa, “Shunga o'xshashini buyurtma qilish” shu mahsulot bilan ochiladi">
          <select className="a-input" value={draft.product_id || ''} onChange={(e) => set({ product_id: e.target.value || null })}>
            <option value="">— tanlanmagan —</option>
            {prods.map((p) => <option key={p.id} value={p.id}>{p.name_uz}</option>)}
          </select>
        </Field>
        <Field label="Dizayn tavsifi (o'zbekcha)"><textarea className="a-input min-h-[80px]" maxLength={400} value={draft.design_uz} placeholder="Masalan: urma usulida portret, oltin rangli yozuv, ravoqli shakl" onChange={(e) => set({ design_uz: e.target.value })} /></Field>
        <Field label="Dizayn tavsifi (ruscha)"><textarea className="a-input min-h-[80px]" maxLength={400} value={draft.design_ru} onChange={(e) => set({ design_ru: e.target.value })} /></Field>
        <Field label="Bajarilgan hudud (o'zbekcha)" hint="Tuman yoki shahar, masalan: Doʻstlik tumani">{inp('region_uz')}</Field>
        <Field label="Bajarilgan hudud (ruscha)">{inp('region_ru', 'Например: Дустликский район')}</Field>
        <Field label="Foto tavsifi — ALT (o'zbekcha)" hint="Fotoda nima borligi, har bir ish uchun boshqacha. Bo'sh bo'lsa — ish nomi olinadi">{inp('alt_uz', '', 160)}</Field>
        <Field label="Foto tavsifi — ALT (ruscha)">{inp('alt_ru', '', 160)}</Field>
      </div>
      <div className="mt-4"><Toggle checked={draft.visible} onChange={(v) => set({ visible: v })} label="Saytda ko'rsatish" /></div>
      <MediaPicker open={pick} onClose={() => setPick(false)} folder="portfolio" aspect={4 / 3} onPick={(m) => setDraft({ ...draft, images: [...draft.images, m.url] })} />
    </Modal>
  );
}
