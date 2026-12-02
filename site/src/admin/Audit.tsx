import { useCallback, useEffect, useState } from 'react';
import { errMsg, supabase } from '../lib/supabase';
import { dateTime } from '../lib/format';
import type { AuditRow } from '../lib/types';
import { Empty, Loading, Modal, PageHeader, useToast } from './ui';

const PAGE = 50;
const ACTION: Record<string, { label: string; cls: string }> = {
  login: { label: 'Kirdi', cls: 'bg-sky-100 text-sky-700' },
  insert: { label: "Qo'shdi", cls: 'bg-emerald-100 text-emerald-700' },
  update: { label: "O'zgartirdi", cls: 'bg-amber-100 text-amber-800' },
  delete: { label: "O'chirdi", cls: 'bg-red-100 text-red-700' },
  publish: { label: "E'lon qildi", cls: 'bg-violet-100 text-violet-700' },
  discard_drafts: { label: 'Qoralamani bekor qildi', cls: 'bg-slate-200 text-slate-700' },
  reset_password: { label: 'Parolni tikladi', cls: 'bg-slate-200 text-slate-700' },
};
const ENTITY: Record<string, string> = {
  site_admins: 'Administratorlar', site_settings: 'Sozlamalar', site_sections: "Sayt bo'limlari", site_texts: 'Matnlar',
  site_media: 'Rasmlar', site_categories: 'Kategoriyalar', site_products: 'Mahsulotlar', site_orders: 'Buyurtmalar', auth: 'Tizim', site: 'Sayt',
};

function summary(r: AuditRow): string {
  const a = (r.after || r.before) as Record<string, unknown> | null;
  if (!a) return '';
  const name = a.name_uz || a.email || a.name || a.key || (a.no ? `№${a.no}` : '');
  const keys = r.action === 'update' && r.after ? Object.keys(r.after as object).join(', ') : '';
  return [name, keys && `maydonlar: ${keys}`].filter(Boolean).join(' · ');
}

export default function Audit() {
  const toast = useToast();
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [page, setPage] = useState(0);
  const [entity, setEntity] = useState('');
  const [who, setWho] = useState('');
  const [open, setOpen] = useState<AuditRow | null>(null);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    let q = supabase.from('site_audit_log').select('*', { count: 'exact' });
    if (entity) q = q.eq('entity', entity);
    if (who.trim()) q = q.ilike('email', `%${who.trim().replace(/[%_]/g, '')}%`);
    const { data, error, count } = await q.order('at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) toast(errMsg(error), 'err');
    setRows((data as AuditRow[]) || []); setTotal(count || 0);
  }, [page, entity, who, toast]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(0); }, [entity, who]);

  return (
    <div>
      <PageHeader title="Audit log" subtitle="Kim, qachon, nimani va qanday o'zgartirgan" />
      <div className="a-card !p-0">
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <select className="a-input !w-auto" value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">Barcha bo'limlar</option>
            {Object.entries(ENTITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input className="a-input sm:!w-64" placeholder="Administrator email…" value={who} onChange={(e) => setWho(e.target.value)} />
        </div>
        {!rows ? <Loading /> : !rows.length ? <Empty text="Yozuv yo'q" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="a-th">Vaqt</th><th className="a-th">Kim</th><th className="a-th">Amal</th><th className="a-th">Bo'lim</th><th className="a-th">Tafsilot</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setOpen(r)}>
                    <td className="a-td">{dateTime(r.at)}</td>
                    <td className="a-td">{r.email || '—'}</td>
                    <td className="a-td"><span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${ACTION[r.action]?.cls || 'bg-slate-100'}`}>{ACTION[r.action]?.label || r.action}</span></td>
                    <td className="a-td">{ENTITY[r.entity] || r.entity}</td>
                    <td className="a-td max-w-[360px] truncate text-slate-500">{summary(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > PAGE && (
          <div className="flex items-center justify-between border-t border-slate-100 p-3 text-sm">
            <button className="a-btn-o" disabled={page === 0} onClick={() => setPage(page - 1)}>← Oldingi</button>
            <span className="text-slate-500">{page + 1} / {Math.ceil(total / PAGE)}</span>
            <button className="a-btn-o" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Keyingi →</button>
          </div>
        )}
      </div>
      {open && (
        <Modal open wide title={`${ACTION[open.action]?.label || open.action} · ${ENTITY[open.entity] || open.entity}`} onClose={() => setOpen(null)}>
          <div className="mb-3 text-sm text-slate-600">{dateTime(open.at)} · {open.email}</div>
          <div className="grid gap-3 md:grid-cols-2">
            <div><div className="a-label">Oldin</div><pre className="max-h-96 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{open.before ? JSON.stringify(open.before, null, 2) : '—'}</pre></div>
            <div><div className="a-label">Keyin</div><pre className="max-h-96 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">{open.after ? JSON.stringify(open.after, null, 2) : '—'}</pre></div>
          </div>
        </Modal>
      )}
    </div>
  );
}
