import { Fragment, useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Monitor, ShoppingBag, Smartphone, Tablet } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls, countryName, dateTime, duration, flag } from '../lib/format';
import type { SessionRow, Stats } from '../lib/types';
import { DEVICE_LABEL } from './Dashboard';
import { Empty, Loading, PageHeader, RangePicker, makeRange, type Range } from './ui';

const PAGE = 50;

function DeviceIcon({ d }: { d: string | null }) {
  if (d === 'mobile') return <Smartphone size={15} className="text-amber-600" />;
  if (d === 'tablet') return <Tablet size={15} className="text-sky-600" />;
  return <Monitor size={15} className="text-slate-600" />;
}

interface PV { path: string; product_id: string | null; at: string; active_sec: number }

export default function Visitors() {
  const [range, setRange] = useState<Range>(() => makeRange('7d'));
  const [country, setCountry] = useState('');
  const [device, setDevice] = useState('');
  const [ordered, setOrdered] = useState<'' | 'yes' | 'no'>('');
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [pvs, setPvs] = useState<Record<string, PV[]>>({});
  const [pnames, setPnames] = useState<Record<string, string>>({});

  useEffect(() => {
    supabase.from('site_products').select('id,name_uz').then(({ data }) => {
      const m: Record<string, string> = {};
      (data || []).forEach((p: { id: string; name_uz: string }) => { m[p.id] = p.name_uz; });
      setPnames(m);
    });
  }, []);

  useEffect(() => {
    supabase.rpc('site_stats', { p_from: range.from.toISOString(), p_to: range.to.toISOString(), p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tashkent' })
      .then(({ data }) => setStats(data as Stats));
  }, [range]);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('site_sessions').select('*', { count: 'exact' })
      .gte('started_at', range.from.toISOString()).lte('started_at', range.to.toISOString());
    if (country) q = country === '??' ? q.is('country', null) : q.eq('country', country);
    if (device) q = q.eq('device', device);
    if (ordered) q = q.eq('ordered', ordered === 'yes');
    const { data, count, error } = await q.order('started_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (error) setErr(errMsg(error)); else { setErr(''); setRows((data as SessionRow[]) || []); setTotal(count || 0); }
    setLoading(false);
  }, [range, country, device, ordered, page]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(0); }, [range, country, device, ordered]);

  const toggle = async (id: string) => {
    if (open === id) { setOpen(null); return; }
    setOpen(id);
    if (!pvs[id]) {
      const { data } = await supabase.from('site_pageviews').select('path,product_id,at,active_sec').eq('session_id', id).order('at');
      setPvs((m) => ({ ...m, [id]: (data as PV[]) || [] }));
    }
  };

  const countries = stats?.countries || [];
  const maxC = Math.max(1, ...countries.map((c) => c.sessions));

  return (
    <div>
      <PageHeader title="Tashrifchilar" subtitle="Anonim tashriflar: ism-familiya aniqlanmaydi, IP manzil saqlanmaydi" actions={<RangePicker value={range} onChange={setRange} />} />

      <div className="a-card mb-4">
        <h3 className="mb-3 font-bold">Mamlakatlar reytingi</h3>
        {countries.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {countries.map((c, i) => (
              <button key={c.country} onClick={() => setCountry(country === c.country ? '' : c.country)}
                className={cls('relative overflow-hidden rounded-xl border p-3 text-left transition', country === c.country ? 'border-slate-900 ring-2 ring-slate-900/10' : 'border-slate-200 hover:border-slate-400')}>
                <div className="absolute inset-x-0 bottom-0 h-1 bg-amber-200"><div className="h-full bg-amber-500" style={{ width: `${(c.sessions / maxC) * 100}%` }} /></div>
                <div className="flex items-center gap-2"><span className="text-2xl leading-none">{flag(c.country)}</span><span className="text-xs font-semibold text-slate-400">#{i + 1}</span></div>
                <div className="mt-1 truncate text-sm font-semibold text-slate-800">{countryName(c.country)}</div>
                <div className="text-xs text-slate-500">{c.sessions} tashrif{c.orders ? ` · ${c.orders} buyurtma` : ''}</div>
              </button>
            ))}
          </div>
        ) : <Empty text="Bu davrda tashrif yo'q" />}
      </div>

      <div className="a-card !p-0">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
          <select className="a-input !w-auto" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">Barcha mamlakatlar</option>
            {countries.map((c) => <option key={c.country} value={c.country}>{flag(c.country)} {countryName(c.country)}</option>)}
          </select>
          <select className="a-input !w-auto" value={device} onChange={(e) => setDevice(e.target.value)}>
            <option value="">Barcha qurilmalar</option>
            <option value="mobile">Mobil</option><option value="desktop">Kompyuter</option><option value="tablet">Planshet</option>
          </select>
          <select className="a-input !w-auto" value={ordered} onChange={(e) => setOrdered(e.target.value as '' | 'yes' | 'no')}>
            <option value="">Hammasi</option><option value="yes">Buyurtma berganlar</option><option value="no">Buyurtma bermaganlar</option>
          </select>
          <span className="ml-auto text-xs text-slate-500">Jami: <b>{total}</b> tashrif</span>
        </div>
        {err && <div className="p-4 text-sm text-red-600">{err}</div>}
        {loading ? <Loading /> : rows.length === 0 ? <Empty text="Tashrif topilmadi" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr>
                <th className="a-th w-8" /><th className="a-th">Vaqt</th><th className="a-th">Joylashuv</th><th className="a-th">Qurilma</th>
                <th className="a-th">Manba</th><th className="a-th">Sahifalar</th><th className="a-th">Faol vaqt</th><th className="a-th">Buyurtma</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <Fragment key={r.id}>
                    <tr className="cursor-pointer hover:bg-slate-50" onClick={() => toggle(r.id)}>
                      <td className="a-td">{open === r.id ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</td>
                      <td className="a-td">{dateTime(r.started_at)}</td>
                      <td className="a-td">{flag(r.country)} {countryName(r.country)}{r.city ? <span className="text-slate-400">, {r.city}</span> : ''}</td>
                      <td className="a-td"><span className="flex items-center gap-1.5"><DeviceIcon d={r.device} />{DEVICE_LABEL[r.device || 'unknown']} <span className="text-slate-400">· {r.os} · {r.browser}</span></span></td>
                      <td className="a-td"><span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold">{r.source}</span></td>
                      <td className="a-td tabular-nums">{r.pages}</td>
                      <td className="a-td tabular-nums">{duration(r.active_sec)}</td>
                      <td className="a-td">{r.ordered ? <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700"><ShoppingBag size={12} />Ha</span> : <span className="text-xs text-slate-400">Yo'q</span>}</td>
                    </tr>
                    {open === r.id && (
                      <tr><td colSpan={8} className="bg-slate-50 px-6 py-3">
                        <div className="mb-2 text-xs text-slate-500">Kirish sahifasi: <b>{r.landing}</b>{r.referrer && <> · Qayerdan: <span className="break-all">{r.referrer}</span></>} · Til: {r.lang}</div>
                        {!pvs[r.id] ? <span className="text-xs text-slate-400">Yuklanmoqda…</span> : (
                          <ol className="space-y-1 text-sm">
                            {pvs[r.id].map((p, i) => (
                              <li key={i} className="flex flex-wrap gap-x-3 text-slate-700">
                                <span className="w-12 tabular-nums text-slate-400">{new Date(p.at).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' })}</span>
                                <span className="font-mono text-xs">{p.path}</span>
                                {p.product_id && <span className="rounded bg-amber-100 px-1.5 text-xs text-amber-800">{pnames[p.product_id] || 'Mahsulot'}</span>}
                                <span className="text-xs text-slate-400">{duration(p.active_sec)}</span>
                              </li>
                            ))}
                          </ol>
                        )}
                      </td></tr>
                    )}
                  </Fragment>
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
    </div>
  );
}
