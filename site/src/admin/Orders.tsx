import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, ExternalLink, FileText, Link2, PenLine, Phone, RefreshCw, Ruler, Search, Send } from 'lucide-react';
import { ORDER_BUCKET, errMsg, supabase } from '../lib/supabase';
import { cls, countryName, dateTime, flag, phoneHref } from '../lib/format';
import { ORDER_STATUSES, STATUS_LABEL, type Order, type OrderHistory, type OrderStatus } from '../lib/types';
import { COLORS, FONTS, SHAPES, STONES } from '../features/designer';
import { sillSummary, sizeText } from '../features/sillPrice';
import { Empty, Loading, Modal, PageHeader, useToast } from './ui';

const PAGE = 30;
const PROGRESS: OrderStatus[] = ['accepted', 'contacted', 'estimating', 'production', 'ready', 'installed'];

export const STATUS_TONE: Record<OrderStatus, string> = {
  new: 'bg-red-100 text-red-700',
  accepted: 'bg-sky-100 text-sky-700',
  contacted: 'bg-indigo-100 text-indigo-700',
  estimating: 'bg-violet-100 text-violet-700',
  production: 'bg-amber-100 text-amber-800',
  ready: 'bg-lime-100 text-lime-800',
  installed: 'bg-teal-100 text-teal-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-slate-200 text-slate-600',
};

export function StatusBadge({ s }: { s: OrderStatus }) {
  return <span className={cls('inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold', STATUS_TONE[s])}>{STATUS_LABEL[s].uz}</span>;
}

const TABS: { key: string; label: string }[] = [
  { key: '', label: 'Hammasi' }, { key: 'new', label: 'Yangi' }, { key: 'progress', label: 'Jarayonda' },
  { key: 'completed', label: 'Yakunlangan' }, { key: 'cancelled', label: 'Bekor' },
];

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [openId, setOpenId] = useState<string | null>(params.get('open'));

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase.from('site_orders').select('*', { count: 'exact' });
    if (status === 'progress') query = query.in('status', PROGRESS);
    else if (status) query = query.eq('status', status);
    const s = q.trim();
    if (s) {
      const n = Number(s.replace(/\D/g, ''));
      const safe = s.replace(/[,()*%]/g, ' ');
      query = /^\d{1,7}$/.test(s) && n ? query.or(`no.eq.${n},phone.ilike.*${safe}*`) : query.or(`name.ilike.*${safe}*,phone.ilike.*${safe}*,comment.ilike.*${safe}*`);
    }
    const { data, count, error } = await query.order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) setErr(errMsg(error)); else { setErr(''); setRows((data as Order[]) || []); setTotal(count || 0); }
    setLoading(false);
  }, [status, q, page]);

  useEffect(() => { const id = setTimeout(load, q ? 300 : 0); return () => clearTimeout(id); }, [load, q]);
  useEffect(() => { setPage(0); }, [status, q]);
  useEffect(() => {
    const on = () => load();
    window.addEventListener('marmar:new-order', on);
    return () => window.removeEventListener('marmar:new-order', on);
  }, [load]);
  useEffect(() => { const o = params.get('open'); if (o) setOpenId(o); }, [params]);

  const setStatusTab = (k: string) => { const p = new URLSearchParams(params); if (k) p.set('status', k); else p.delete('status'); p.delete('open'); setParams(p); };

  return (
    <div>
      <PageHeader title="Buyurtmalar" subtitle="Saytdan kelgan arizalar — ichki dasturda ham ko'rinadi" actions={<button className="a-btn-o" onClick={load}><RefreshCw size={16} />Yangilash</button>} />
      <div className="a-card !p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <div className="no-scrollbar flex overflow-x-auto rounded-lg border border-slate-200 p-0.5">
            {TABS.map((t) => <button key={t.key} onClick={() => setStatusTab(t.key)} className={cls('shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold', status === t.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100')}>{t.label}</button>)}
          </div>
          <div className="relative ml-auto w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="a-input !pl-9" placeholder="№, ism, telefon…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        {err && <div className="p-4 text-sm text-red-600">{err}</div>}
        {loading ? <Loading /> : rows.length === 0 ? <Empty text="Buyurtma topilmadi" /> : (
          <>
            {/* Telefon uchun kartalar */}
            <div className="divide-y divide-slate-100 md:hidden">
              {rows.map((o) => (
                <button key={o.id} onClick={() => setOpenId(o.id)} className="block w-full p-4 text-left hover:bg-slate-50">
                  <div className="flex items-center justify-between gap-2"><b>№{o.no} · {o.name}</b><StatusBadge s={o.status} /></div>
                  <div className="mt-1 text-sm text-slate-600">{o.phone}</div>
                  <div className="mt-1 text-xs text-slate-400">{dateTime(o.created_at)} · {o.product_name || '—'} · {o.source}</div>
                </button>
              ))}
            </div>
            {/* Kompyuter uchun jadval */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead className="bg-slate-50"><tr>
                  <th className="a-th">№</th><th className="a-th">Sana</th><th className="a-th">Mijoz</th><th className="a-th">Telefon</th>
                  <th className="a-th">Mahsulot</th><th className="a-th">Mamlakat</th><th className="a-th">Manba</th><th className="a-th">Holat</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((o) => (
                    <tr key={o.id} onClick={() => setOpenId(o.id)} className={cls('cursor-pointer hover:bg-slate-50', o.status === 'new' && 'bg-red-50/40')}>
                      <td className="a-td font-bold">{o.no}</td>
                      <td className="a-td">{dateTime(o.created_at)}</td>
                      <td className="a-td font-medium text-slate-900">{o.name}</td>
                      <td className="a-td">{o.phone}</td>
                      <td className="a-td max-w-[200px] truncate">{o.product_name || '—'}</td>
                      <td className="a-td">{o.country ? `${flag(o.country)} ${o.country}` : '—'}</td>
                      <td className="a-td">{o.source}</td>
                      <td className="a-td"><StatusBadge s={o.status} />{o.internal_sale && <span className="ml-1 text-xs text-slate-400">· savdo №{o.internal_sale}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {total > PAGE && (
          <div className="flex items-center justify-between border-t border-slate-100 p-3 text-sm">
            <button className="a-btn-o" disabled={page === 0} onClick={() => setPage(page - 1)}>← Oldingi</button>
            <span className="text-slate-500">{page + 1} / {Math.ceil(total / PAGE)} · jami {total}</span>
            <button className="a-btn-o" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Keyingi →</button>
          </div>
        )}
      </div>
      {openId && <OrderDetail id={openId} onClose={() => { setOpenId(null); const p = new URLSearchParams(params); p.delete('open'); setParams(p, { replace: true }); }} onChanged={load} />}
    </div>
  );
}

/** filial nomlari (sayt sozlamalaridan) */
function useBranchNames(): Record<string, string> {
  const [m, setM] = useState<Record<string, string>>({});
  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'main').maybeSingle().then(({ data }) => {
      const list = (data?.value as { branches?: { id: string; name_uz: string }[] } | null)?.branches;
      if (Array.isArray(list)) setM(Object.fromEntries(list.map((b) => [b.id, b.name_uz])));
    });
  }, []);
  return m;
}

function OrderDetail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const branchNames = useBranchNames();
  const [o, setO] = useState<Order | null>(null);
  const [hist, setHist] = useState<OrderHistory[]>([]);
  const [files, setFiles] = useState<{ path: string; url: string }[]>([]);
  const [st, setSt] = useState<OrderStatus>('new');
  const [note, setNote] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data: od }, { data: hd }] = await Promise.all([
      supabase.from('site_orders').select('*').eq('id', id).maybeSingle(),
      supabase.from('site_order_history').select('*').eq('order_id', id).order('at', { ascending: false }),
    ]);
    const ord = od as Order | null;
    setO(ord); setHist((hd as OrderHistory[]) || []);
    if (ord) {
      setSt(ord.status); setAdminNote(ord.admin_note || '');
      if (ord.attachments?.length) {
        const { data } = await supabase.storage.from(ORDER_BUCKET).createSignedUrls(ord.attachments, 3600);
        setFiles((data || []).filter((x) => x.signedUrl).map((x) => ({ path: x.path || '', url: x.signedUrl || '' })));
      } else setFiles([]);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!o) return;
    setBusy(true);
    try {
      if (st !== o.status || note.trim()) {
        const { error } = await supabase.rpc('site_order_set_status', { p_id: o.id, p_status: st, p_note: note.trim() });
        if (error) throw error;
      }
      if (adminNote !== (o.admin_note || '')) {
        const { error } = await supabase.from('site_orders').update({ admin_note: adminNote }).eq('id', o.id);
        if (error) throw error;
      }
      toast('Saqlandi'); setNote(''); await load(); onChanged();
    } catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  };

  const tg = o ? 'https://t.me/+' + o.phone.replace(/\D/g, '') : '';

  return (
    <Modal open onClose={onClose} wide title={o ? `Buyurtma №${o.no}` : 'Buyurtma'}
      footer={o && <><button className="a-btn-o" onClick={onClose}>Yopish</button><button className="a-btn" disabled={busy} onClick={save}>Saqlash</button></>}>
      {!o ? <Loading /> : (
        <div className="grid gap-5 md:grid-cols-5">
          <div className="space-y-4 md:col-span-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><div className="text-lg font-bold">{o.name}</div><StatusBadge s={o.status} /></div>
              <div className="mt-1 text-slate-700">{o.phone}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={phoneHref(o.phone)} className="a-btn !bg-emerald-600 hover:!bg-emerald-700"><Phone size={15} />Qo'ng'iroq</a>
                <a href={tg} target="_blank" rel="noopener noreferrer" className="a-btn-o"><Send size={15} />Telegram</a>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt className="text-xs text-slate-500">Sana</dt><dd className="font-medium">{dateTime(o.created_at)}</dd></div>
              <div><dt className="text-xs text-slate-500">Mamlakat</dt><dd className="font-medium">{o.country ? `${flag(o.country)} ${countryName(o.country)}` : '—'}</dd></div>
              <div><dt className="text-xs text-slate-500">Mahsulot / xizmat</dt><dd className="font-medium">{o.product_name || '—'}</dd></div>
              {o.branch && <div><dt className="text-xs text-slate-500">Filial</dt><dd className="font-medium">{branchNames[o.branch] || o.branch}</dd></div>}
              <div><dt className="text-xs text-slate-500">Manba · til</dt><dd className="font-medium">{o.source} · {o.lang}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-slate-500">Ichki dastur</dt><dd className="font-medium">{o.internal_sale ? <span className="inline-flex items-center gap-1"><Link2 size={14} />Savdo №{o.internal_sale} bilan bog'langan</span> : "Ustaxona dasturida “Sayt” bo'limida ko'rinadi"}</dd></div>
            </dl>
            {o.kind === 'sill' && o.sill && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-sky-800"><Ruler size={14} />Padakolnik o'lchamlari</div>
                  <button type="button" className="a-btn-o !px-2 !py-1 text-xs" onClick={() => {
                    navigator.clipboard?.writeText(sillSummary(o.sill!, 'uz')).then(() => toast('Nusxa olindi'));
                  }}><Copy size={13} />Nusxa</button>
                </div>
                <div className="mt-2 text-base font-bold text-slate-900">
                  {[o.sill.stone_name, o.sill.color_name && o.sill.color_name.toLowerCase()].filter(Boolean).join(', ')}
                  {o.sill.edge_name && <span className="font-normal text-slate-600"> · qirra: {o.sill.edge_name.toLowerCase()}</span>}
                </div>
                <table className="mt-2 w-full text-sm">
                  <thead><tr className="text-left text-xs text-slate-500"><th className="py-1 font-semibold">№</th><th className="py-1 font-semibold">O'lcham (uzunlik × eni)</th><th className="py-1 text-right font-semibold">Soni</th></tr></thead>
                  <tbody>
                    {o.sill.rows.map((r, i) => (
                      <tr key={i} className="border-t border-sky-100"><td className="py-1.5">{i + 1}</td><td className="py-1.5 font-semibold">{sizeText(r, 'uz')}</td><td className="py-1.5 text-right">{r.q}</td></tr>
                    ))}
                  </tbody>
                </table>
                {o.sill.est ? <div className="mt-1 text-sm text-slate-600">Saytdagi taxminiy narx: <b className="text-slate-900">{o.sill.est.toLocaleString('ru-RU').replace(/,/g, ' ')} so'm</b></div> : null}
              </div>
            )}
            {o.design && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800"><PenLine size={14} />Mijoz konstruktorda yozgan matn</div>
                  <button type="button" className="a-btn-o !px-2 !py-1 text-xs" onClick={() => {
                    const d = o.design!;
                    navigator.clipboard?.writeText([d.name, [d.born, d.died].filter(Boolean).join(' – '), d.text].filter(Boolean).join('\n')).then(() => toast('Nusxa olindi'));
                  }}><Copy size={13} />Nusxa</button>
                </div>
                <div className="mt-2 text-base font-bold text-slate-900" translate="no">{o.design.name || '—'}</div>
                <div className="text-sm text-slate-700">{[o.design.born, o.design.died].filter(Boolean).join(' – ')}</div>
                {o.design.text && <div className="mt-1 whitespace-pre-line text-sm text-slate-700" translate="no">{o.design.text}</div>}
                <div className="mt-1 text-xs text-slate-500">{[STONES[o.design.stone]?.uz, SHAPES[o.design.shape]?.uz && `shakl: ${SHAPES[o.design.shape].uz}`, FONTS[o.design.font]?.uz && `shrift: ${FONTS[o.design.font].uz}`, COLORS[o.design.color]?.uz && `yozuv: ${COLORS[o.design.color].uz}`, o.design.photo && 'portret bor'].filter(Boolean).join(' · ')}</div>
              </div>
            )}
            {o.comment && <div><div className="a-label">Mijoz izohi</div><div className="whitespace-pre-line rounded-xl border border-slate-200 p-3 text-sm">{o.comment}</div></div>}
            {files.length > 0 && (
              <div>
                <div className="a-label">Biriktirilgan fayllar ({files.length})</div>
                <div className="flex flex-wrap gap-2">
                  {files.map((f) => /\.pdf$/i.test(f.path)
                    ? <a key={f.path} href={f.url} target="_blank" rel="noopener noreferrer" className="grid h-24 w-24 place-items-center rounded-lg border border-slate-200 text-xs text-slate-600"><FileText />PDF</a>
                    : <a key={f.path} href={f.url} target="_blank" rel="noopener noreferrer" className="group relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200"><img src={f.url} alt="" className="h-full w-full object-cover" /><ExternalLink size={14} className="absolute right-1 top-1 text-white opacity-0 drop-shadow group-hover:opacity-100" /></a>)}
                </div>
              </div>
            )}
          </div>
          <div className="space-y-4 md:col-span-2">
            <div>
              <label className="a-label">Holat</label>
              <select className="a-input" value={st} onChange={(e) => setSt(e.target.value as OrderStatus)}>
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s].uz}</option>)}
              </select>
            </div>
            <div><label className="a-label">Tarixga izoh (ixtiyoriy)</label><input className="a-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: narx 4 500 000 deb kelishildi" /></div>
            <div><label className="a-label">Ichki eslatma</label><textarea className="a-input min-h-[70px]" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} /></div>
            <div>
              <div className="a-label">Buyurtma tarixi</div>
              <ol className="relative space-y-3 border-l border-slate-200 pl-4">
                {hist.map((h) => (
                  <li key={h.id} className="text-sm">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-slate-300" />
                    <div className="flex flex-wrap items-center gap-1.5">{h.status_from && h.status_from !== h.status_to && <><StatusBadge s={h.status_from} /><span className="text-slate-400">→</span></>}<StatusBadge s={h.status_to} /></div>
                    {h.note && <div className="mt-0.5 text-slate-700">{h.note}</div>}
                    <div className="text-xs text-slate-400">{dateTime(h.at)} · {h.by_name || '—'}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
