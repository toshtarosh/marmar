import { useCallback, useEffect, useState } from 'react';
import { Check, MessageSquareQuote, Star, Trash2, X } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls, dateTime } from '../lib/format';
import type { Review } from '../lib/types';
import { Empty, Loading, PageHeader, useConfirm, useToast } from './ui';

type Tab = 'pending' | 'approved' | 'rejected';
const TABS: { k: Tab; label: string }[] = [
  { k: 'pending', label: 'Kutilmoqda' }, { k: 'approved', label: 'Saytda' }, { k: 'rejected', label: 'Rad etilgan' },
];

function Stars({ v }: { v: number }) {
  return <span className="inline-flex">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} className={i <= v ? 'text-amber-500' : 'text-slate-300'} fill={i <= v ? 'currentColor' : 'none'} />)}</span>;
}

export default function ReviewsAdmin() {
  const toast = useToast();
  const { ask, node } = useConfirm();
  const [tab, setTab] = useState<Tab>('pending');
  const [list, setList] = useState<Review[] | null>(null);
  const [counts, setCounts] = useState<Record<Tab, number>>({ pending: 0, approved: 0, rejected: 0 });
  const [reply, setReply] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setList(null);
    const [l, c] = await Promise.all([
      supabase.from('site_reviews').select('*').eq('status', tab).order('created_at', { ascending: false }).limit(200),
      supabase.from('site_reviews').select('status'),
    ]);
    if (l.error) toast(errMsg(l.error), 'err');
    setList((l.data as Review[]) || []);
    const cc: Record<Tab, number> = { pending: 0, approved: 0, rejected: 0 };
    for (const r of (c.data as { status: Tab }[]) || []) cc[r.status] = (cc[r.status] || 0) + 1;
    setCounts(cc);
  }, [tab, toast]);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (r: Review, status: Tab) => {
    const v: Partial<Review> = { status };
    if (reply[r.id] !== undefined) v.reply = reply[r.id].trim();
    const { error } = await supabase.from('site_reviews').update(v).eq('id', r.id);
    if (error) return toast(errMsg(error), 'err');
    toast(status === 'approved' ? 'Tasdiqlandi — saytda chiqadi' : status === 'rejected' ? 'Rad etildi' : 'Saqlandi');
    load();
  };
  const saveReply = async (r: Review) => {
    const { error } = await supabase.from('site_reviews').update({ reply: (reply[r.id] ?? r.reply).trim() }).eq('id', r.id);
    if (error) return toast(errMsg(error), 'err');
    toast('Javob saqlandi'); load();
  };
  const remove = async (r: Review) => {
    if (!await ask(`${r.name} sharhi o'chirilsinmi?`, true)) return;
    const { error } = await supabase.from('site_reviews').delete().eq('id', r.id);
    if (error) return toast(errMsg(error), 'err');
    toast("O'chirildi"); load();
  };

  return (
    <div>
      <PageHeader title="Mijoz sharhlari" subtitle="Tasdiqlangan sharhlar sayt va ilovada ko'rinadi" />
      <div className="mb-3 flex gap-1.5">
        {TABS.map((x) => (
          <button key={x.k} onClick={() => setTab(x.k)} className={cls('rounded-lg border px-3 py-1.5 text-sm font-semibold', tab === x.k ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700')}>
            {x.label}{counts[x.k] > 0 && <span className={cls('ml-1.5 rounded-full px-1.5 text-xs', tab === x.k ? 'bg-white/20' : x.k === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100')}>{counts[x.k]}</span>}
          </button>
        ))}
      </div>
      {!list ? <Loading /> : !list.length ? <div className="a-card"><Empty text="Bu yerda sharh yo'q" icon={<MessageSquareQuote size={28} />} /></div> : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <div key={r.id} className="a-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">{r.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500"><Stars v={r.rating} />{dateTime(r.created_at)}{r.order_no ? ` · buyurtma №${r.order_no}` : ''}</div>
                </div>
                <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" onClick={() => remove(r)} aria-label="O'chirish"><Trash2 size={16} /></button>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
              <label className="mt-3 block">
                <span className="a-label">Javobingiz (ixtiyoriy, saytda ko'rinadi)</span>
                <textarea className="a-input min-h-[60px]" maxLength={600} value={reply[r.id] ?? r.reply} onChange={(e) => setReply({ ...reply, [r.id]: e.target.value })} />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                {r.status !== 'approved' && <button className="a-btn" onClick={() => setStatus(r, 'approved')}><Check size={15} />Tasdiqlash</button>}
                {r.status !== 'rejected' && <button className="a-btn-o" onClick={() => setStatus(r, 'rejected')}><X size={15} />Rad etish</button>}
                {(reply[r.id] ?? r.reply) !== r.reply && <button className="a-btn-o" onClick={() => saveReply(r)}>Javobni saqlash</button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {node}
    </div>
  );
}
