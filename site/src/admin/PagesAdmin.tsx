import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Eye, EyeOff, FileText, HelpCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls } from '../lib/format';
import type { SitePage } from '../lib/types';
import { ImageField } from './media';
import { Empty, Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

type Draft = Omit<SitePage, 'id' | 'created_at' | 'updated_at'> & { id?: string };
const blank = (): Draft => ({ slug: '', kind: 'article', title_uz: '', title_ru: '', desc_uz: '', desc_ru: '', body_uz: '', body_ru: '', image: '', visible: true, sort: 100 });
const KIND: Record<SitePage['kind'], { label: string; cls: string; icon: typeof FileText }> = {
  page: { label: 'Sahifa', cls: 'bg-sky-100 text-sky-700', icon: FileText },
  faq: { label: 'Savollar', cls: 'bg-violet-100 text-violet-700', icon: HelpCircle },
  article: { label: 'Maqola', cls: 'bg-emerald-100 text-emerald-700', icon: BookOpen },
};
const slugify = (s: string) => s.toLowerCase().replace(/[ʻʼ'`‘’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export default function PagesAdmin() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [list, setList] = useState<SitePage[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('site_pages').select('*').order('kind').order('sort').order('created_at', { ascending: false });
    if (error) toast(errMsg(error), 'err');
    setList((data as SitePage[]) || []);
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const patch = async (p: SitePage, v: Partial<SitePage>) => {
    setList((l) => (l || []).map((x) => (x.id === p.id ? { ...x, ...v } : x)));
    const { error } = await supabase.from('site_pages').update(v).eq('id', p.id);
    if (error) { toast(errMsg(error), 'err'); load(); }
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.title_uz.trim()) return toast("O'zbekcha sarlavhani kiriting", 'err');
    const slug = draft.slug || slugify(draft.title_uz);
    if (!/^[a-z0-9-]{2,60}$/.test(slug)) return toast("Manzil faqat lotin harflari, raqam va '-' dan iborat bo'lsin", 'err');
    setBusy(true);
    const { id, ...rest } = draft;
    const row = { ...rest, slug, title_uz: rest.title_uz.trim(), title_ru: rest.title_ru.trim() };
    const { error } = id ? await supabase.from('site_pages').update(row).eq('id', id) : await supabase.from('site_pages').insert(row);
    setBusy(false);
    if (error) return toast(/duplicate|unique/i.test(error.message) ? 'Bu manzil band — boshqasini yozing' : errMsg(error), 'err');
    toast(row.visible ? "Saqlandi va saytda ko'rinadi" : 'Saqlandi (yashirilgan)'); setDraft(null); load();
  };

  const remove = async (p: SitePage) => {
    if (!await ask(`"${p.title_uz}" o'chirilsinmi? Buni qaytarib bo'lmaydi.`, true)) return;
    const { error } = await supabase.from('site_pages').delete().eq('id', p.id);
    if (error) return toast(errMsg(error), 'err');
    toast("O'chirildi"); load();
  };

  const url = (p: { kind: string; slug: string }) => (p.kind === 'article' ? `/maqolalar/${p.slug}` : `/${p.slug}`);
  const fixed = !!draft?.id && draft.kind !== 'article';

  return (
    <div>
      <PageHeader title="Sahifalar va maqolalar" subtitle="Xizmatlar, Uzoqdan buyurtma, Shartlar, Portret, Tosh turlari, Savollar va foydali maqolalar"
        actions={<button className="a-btn" onClick={() => setDraft(blank())}><Plus size={16} />Yangi maqola</button>} />
      <div className="a-card !p-0">
        {!list ? <Loading /> : !list.length ? <Empty text="Hali sahifa yo'q." icon={<FileText size={28} />} /> : (
          <div className="divide-y divide-slate-100">
            {list.map((p) => {
              const K = KIND[p.kind];
              return (
                <div key={p.id} className={cls('flex items-center gap-3 p-3', !p.visible && 'opacity-60')}>
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400"><K.icon size={20} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cls('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase', K.cls)}>{K.label}</span>
                      <span className="truncate font-semibold text-slate-900">{p.title_uz}</span>
                    </div>
                    <a href={url(p)} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-slate-500 hover:underline">toshtarosh.uz{url(p)}{!p.visible ? ' · yashirilgan' : ''}</a>
                  </div>
                  <button title={p.visible ? "Saytda ko'rinadi" : 'Yashirilgan'} onClick={() => patch(p, { visible: !p.visible })} className={cls('rounded-lg p-2', p.visible ? 'text-emerald-600' : 'text-slate-400')}>{p.visible ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                  <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setDraft({ ...p })} aria-label="Tahrirlash"><Pencil size={17} /></button>
                  {p.kind === 'article' && <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => remove(p)} aria-label="O'chirish"><Trash2 size={17} /></button>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {draft && (
        <Modal open wide title={draft.id ? 'Tahrirlash' : 'Yangi maqola'} onClose={() => setDraft(null)}
          footer={<><button className="a-btn-o" onClick={() => setDraft(null)}>Bekor</button><button className="a-btn" disabled={busy} onClick={save}>Saqlash</button></>}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Sarlavha (o'zbekcha) *"><input className="a-input" value={draft.title_uz} maxLength={140} onChange={(e) => setDraft({ ...draft, title_uz: e.target.value })} /></Field>
              <Field label="Sarlavha (ruscha)"><input className="a-input" value={draft.title_ru} maxLength={140} onChange={(e) => setDraft({ ...draft, title_ru: e.target.value })} /></Field>
              <Field label="Manzil" hint={fixed ? "Bu sahifaning manzili o'zgarmaydi" : "Bo'sh qoldirsangiz sarlavhadan avtomatik yasaladi"}>
                <input className="a-input" value={draft.slug} disabled={fixed} placeholder="masalan: granit-yoki-marmar" onChange={(e) => setDraft({ ...draft, slug: slugify(e.target.value) })} />
              </Field>
              <Field label="Qisqa izoh (o'zbekcha)" hint="Google qidiruvida sarlavha ostida chiqadi (160 belgigacha)"><textarea className="a-input" rows={2} maxLength={200} value={draft.desc_uz} onChange={(e) => setDraft({ ...draft, desc_uz: e.target.value })} /></Field>
              <Field label="Qisqa izoh (ruscha)"><textarea className="a-input" rows={2} maxLength={200} value={draft.desc_ru} onChange={(e) => setDraft({ ...draft, desc_ru: e.target.value })} /></Field>
              <ImageField label="Rasm (ixtiyoriy)" value={draft.image} folder="general" aspect={16 / 9} onChange={(u) => setDraft({ ...draft, image: u })} />
              <Toggle checked={draft.visible} onChange={(v) => setDraft({ ...draft, visible: v })} label="Saytda ko'rinsin" />
            </div>
            <div className="space-y-4">
              <Field label="Matn (o'zbekcha)" hint={draft.kind === 'faq' ? "Har bir savol '## ' bilan boshlanadi, keyingi qatorda javob" : "'## ' — sarlavha, '- ' — ro'yxat, **qalin**, [havola](/katalog). Bo'sh qator — yangi xatboshi"}>
                <textarea className="a-input min-h-[260px] font-mono text-[13px]" value={draft.body_uz} maxLength={20000} onChange={(e) => setDraft({ ...draft, body_uz: e.target.value })} />
              </Field>
              <Field label="Matn (ruscha)"><textarea className="a-input min-h-[200px] font-mono text-[13px]" value={draft.body_ru} maxLength={20000} onChange={(e) => setDraft({ ...draft, body_ru: e.target.value })} /></Field>
            </div>
          </div>
        </Modal>
      )}
      {node}
    </div>
  );
}
