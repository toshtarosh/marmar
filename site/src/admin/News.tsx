import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Megaphone, Newspaper, Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls, dateOnly } from '../lib/format';
import type { News } from '../lib/types';
import { ImageField } from './media';
import { Empty, Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

type Draft = Omit<News, 'id' | 'created_at' | 'updated_at'> & { id?: string };
const blank = (): Draft => ({ kind: 'news', title_uz: '', title_ru: '', body_uz: '', body_ru: '', image: '', published: true, pinned: false, ends_at: null });

export default function NewsAdmin() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [list, setList] = useState<News[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('site_news').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false });
    if (error) toast(errMsg(error), 'err');
    setList((data as News[]) || []);
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const patch = async (n: News, v: Partial<News>) => {
    setList((l) => (l || []).map((x) => (x.id === n.id ? { ...x, ...v } : x)));
    const { error } = await supabase.from('site_news').update(v).eq('id', n.id);
    if (error) { toast(errMsg(error), 'err'); load(); }
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.title_uz.trim()) return toast("O'zbekcha sarlavhani kiriting", 'err');
    setBusy(true);
    const { id, ...rest } = draft;
    const row = { ...rest, title_uz: rest.title_uz.trim(), title_ru: rest.title_ru.trim(), ends_at: rest.kind === 'promo' && rest.ends_at ? rest.ends_at : null };
    const { error } = id ? await supabase.from('site_news').update(row).eq('id', id) : await supabase.from('site_news').insert(row);
    setBusy(false);
    if (error) return toast(errMsg(error), 'err');
    toast(row.published ? "Saqlandi va saytda ko'rinadi" : 'Qoralama saqlandi'); setDraft(null); load();
  };

  const remove = async (n: News) => {
    if (!await ask(`"${n.title_uz}" o'chirilsinmi?`, true)) return;
    const { error } = await supabase.from('site_news').delete().eq('id', n.id);
    if (error) return toast(errMsg(error), 'err');
    toast("O'chirildi"); load();
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div>
      <PageHeader title="Yangiliklar va aksiyalar" subtitle="Sayt va mijozlar ilovasining bosh sahifasida chiqadi"
        actions={<button className="a-btn" onClick={() => setDraft(blank())}><Plus size={16} />Yangi e'lon</button>} />
      <div className="a-card !p-0">
        {!list ? <Loading /> : !list.length ? <Empty text="Hali e'lon yo'q. “Yangi e'lon” tugmasini bosing." icon={<Newspaper size={28} />} /> : (
          <div className="divide-y divide-slate-100">
            {list.map((n) => {
              const expired = n.kind === 'promo' && n.ends_at && n.ends_at < today;
              return (
                <div key={n.id} className={cls('flex items-center gap-3 p-3', (!n.published || expired) && 'opacity-60')}>
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    {n.image ? <img src={n.image} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-slate-300">{n.kind === 'promo' ? <Megaphone size={20} /> : <Newspaper size={20} />}</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cls('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase', n.kind === 'promo' ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700')}>{n.kind === 'promo' ? 'Aksiya' : 'Yangilik'}</span>
                      <span className="truncate font-semibold text-slate-900">{n.title_uz}</span>
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {dateOnly(n.created_at)}{n.ends_at ? ` · ${dateOnly(n.ends_at)} gacha${expired ? ' (tugagan)' : ''}` : ''}{!n.published ? ' · qoralama' : ''}
                    </div>
                  </div>
                  <button title={n.pinned ? 'Yuqoridan olish' : 'Yuqoriga mahkamlash'} onClick={() => patch(n, { pinned: !n.pinned })} className={cls('rounded-lg p-2', n.pinned ? 'text-amber-500' : 'text-slate-300 hover:text-slate-500')}>{n.pinned ? <Pin size={18} /> : <PinOff size={18} />}</button>
                  <button title={n.published ? "Saytda ko'rinadi" : 'Yashirilgan'} onClick={() => patch(n, { published: !n.published })} className={cls('rounded-lg p-2', n.published ? 'text-emerald-600' : 'text-slate-400')}>{n.published ? <Eye size={18} /> : <EyeOff size={18} />}</button>
                  <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={() => setDraft({ ...n })} aria-label="Tahrirlash"><Pencil size={17} /></button>
                  <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => remove(n)} aria-label="O'chirish"><Trash2 size={17} /></button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {draft && (
        <Modal open wide title={draft.id ? "E'lonni tahrirlash" : "Yangi e'lon"} onClose={() => setDraft(null)}
          footer={<><button className="a-btn-o" onClick={() => setDraft(null)}>Bekor</button><button className="a-btn" disabled={busy} onClick={save}>Saqlash</button></>}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <Field label="Turi">
                <div className="flex gap-2">
                  {(['news', 'promo'] as const).map((k) => (
                    <button key={k} type="button" onClick={() => setDraft({ ...draft, kind: k })} className={cls('flex-1 rounded-lg border px-3 py-2 text-sm font-semibold', draft.kind === k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-700')}>
                      {k === 'promo' ? 'Aksiya' : 'Yangilik'}
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Sarlavha (o'zbekcha) *"><input className="a-input" value={draft.title_uz} maxLength={140} onChange={(e) => setDraft({ ...draft, title_uz: e.target.value })} /></Field>
              <Field label="Sarlavha (ruscha)"><input className="a-input" value={draft.title_ru} maxLength={140} onChange={(e) => setDraft({ ...draft, title_ru: e.target.value })} /></Field>
              <ImageField label="Rasm" value={draft.image} folder="general" aspect={16 / 10} onChange={(url) => setDraft({ ...draft, image: url })} hint="16:10 nisbatda yaxshi ko'rinadi" />
            </div>
            <div className="space-y-4">
              <Field label="Matn (o'zbekcha)"><textarea className="a-input min-h-[120px]" value={draft.body_uz} maxLength={4000} onChange={(e) => setDraft({ ...draft, body_uz: e.target.value })} /></Field>
              <Field label="Matn (ruscha)"><textarea className="a-input min-h-[100px]" value={draft.body_ru} maxLength={4000} onChange={(e) => setDraft({ ...draft, body_ru: e.target.value })} /></Field>
              {draft.kind === 'promo' && (
                <Field label="Aksiya tugash sanasi" hint="Shu kundan keyin saytda avtomatik ko'rinmaydi. Bo'sh — muddatsiz.">
                  <input type="date" className="a-input" value={draft.ends_at || ''} onChange={(e) => setDraft({ ...draft, ends_at: e.target.value || null })} />
                </Field>
              )}
              <Toggle checked={draft.published} onChange={(v) => setDraft({ ...draft, published: v })} label="Saytda e'lon qilish" />
              <Toggle checked={draft.pinned} onChange={(v) => setDraft({ ...draft, pinned: v })} label="Ro'yxatda eng yuqorida tursin" />
            </div>
          </div>
        </Modal>
      )}
      {node}
    </div>
  );
}
