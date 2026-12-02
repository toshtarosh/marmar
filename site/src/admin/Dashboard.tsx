import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Globe2, Inbox, MonitorSmartphone, RefreshCw, ShoppingBag, Users } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { countryName, duration, flag } from '../lib/format';
import type { Stats } from '../lib/types';
import { useAdmin } from './auth';
import { BarList, Donut, LineChart, Loading, PageHeader, RangePicker, StatCard, makeRange, type Range } from './ui';

export const DEVICE_LABEL: Record<string, string> = { mobile: 'Mobil', desktop: 'Kompyuter', tablet: 'Planshet', unknown: "Noma'lum" };
export const DEVICE_COLOR: Record<string, string> = { mobile: '#c9a14e', desktop: '#0f172a', tablet: '#38bdf8', unknown: '#cbd5e1' };

export default function Dashboard() {
  const { can } = useAdmin();
  const [range, setRange] = useState<Range>(() => makeRange('7d'));
  const [s, setS] = useState<Stats | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('site_stats', {
      p_from: range.from.toISOString(), p_to: range.to.toISOString(),
      p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tashkent',
    });
    if (error) setErr(errMsg(error)); else { setErr(''); setS(data as Stats); }
    setLoading(false);
  }, [range]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const on = () => load();
    window.addEventListener('marmar:new-order', on);
    return () => window.removeEventListener('marmar:new-order', on);
  }, [load]);

  const conv = s && s.sessions ? ((s.converted / s.sessions) * 100).toFixed(1) : '0';

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Sayt va buyurtmalar statistikasi"
        actions={<><RangePicker value={range} onChange={setRange} /><button className="a-btn-o !px-2.5" onClick={load} aria-label="Yangilash"><RefreshCw size={16} /></button></>} />
      {err && <div className="a-card mb-4 border-red-200 bg-red-50 text-sm text-red-700">{err}</div>}
      {loading && !s ? <Loading /> : s && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Bugungi tashrifchilar" value={s.visitors_today} icon={<Users size={16} />} tone="blue" />
            <StatCard label="Jami tashrifchilar" value={s.visitors_total} icon={<Globe2 size={16} />} />
            <StatCard label="Bugungi buyurtmalar" value={s.orders_today} icon={<ShoppingBag size={16} />} tone="gold" />
            <StatCard label="Jami buyurtmalar" value={s.orders_total} icon={<Inbox size={16} />} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Link to="/admin/orders?status=new"><StatCard label="Yangi" value={s.orders_new} icon={<Inbox size={16} />} tone="red" /></Link>
            <Link to="/admin/orders?status=progress"><StatCard label="Ko'rib chiqilmoqda" value={s.orders_progress} icon={<Clock size={16} />} tone="gold" /></Link>
            <Link to="/admin/orders?status=completed"><StatCard label="Yakunlangan" value={s.orders_done} icon={<CheckCircle2 size={16} />} tone="green" /></Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="a-card lg:col-span-2">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">Tashriflar va buyurtmalar</h3>
                <div className="flex gap-4 text-xs text-slate-500">
                  <span>Tashrif: <b className="text-slate-900">{s.visitors}</b></span>
                  <span>Sahifa ko'rish: <b className="text-slate-900">{s.pageviews}</b></span>
                  <span>Konversiya: <b className="text-slate-900">{conv}%</b></span>
                  <span>O'rtacha vaqt: <b className="text-slate-900">{duration(s.avg_active_sec)}</b></span>
                </div>
              </div>
              <LineChart
                data={s.daily.map((d) => ({ label: d.day.slice(8, 10) + '.' + d.day.slice(5, 7), values: [d.visitors, d.orders] }))}
                series={[{ name: 'Tashrifchilar', color: '#0f172a' }, { name: 'Buyurtmalar', color: '#c9a14e' }]} />
            </div>
            <div className="a-card">
              <h3 className="mb-4 flex items-center gap-2 font-bold"><MonitorSmartphone size={18} />Qurilmalar</h3>
              <Donut parts={['mobile', 'desktop', 'tablet', 'unknown'].filter((k) => s.devices[k]).map((k) => ({ label: DEVICE_LABEL[k], value: s.devices[k] || 0, color: DEVICE_COLOR[k] }))} />
              <h3 className="mb-2 mt-6 font-bold">Manbalar</h3>
              <BarList items={s.sources.map((x) => ({ label: x.source, value: x.sessions }))} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="a-card">
              <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Mamlakatlar</h3>{can('analytics') && <Link to="/admin/visitors" className="text-xs font-semibold text-slate-500 hover:text-slate-900">Batafsil →</Link>}</div>
              <BarList items={s.countries.slice(0, 10).map((c) => ({ label: <span>{flag(c.country)} {countryName(c.country)}</span>, value: c.sessions, sub: c.orders ? <span className="ml-1 text-xs font-normal text-amber-600">· {c.orders} buyurtma</span> : undefined }))} />
            </div>
            <div className="a-card">
              <h3 className="mb-3 font-bold">Eng ko'p ko'rilgan sahifalar</h3>
              <BarList items={s.top_pages.map((p) => ({ label: <span className="font-mono text-xs">{p.path}</span>, value: p.views }))} />
            </div>
            <div className="a-card">
              <h3 className="mb-3 font-bold">Eng ko'p qiziqilgan mahsulotlar</h3>
              <BarList items={s.top_products.map((p) => ({ label: p.name, value: p.views, sub: p.orders ? <span className="ml-1 text-xs font-normal text-amber-600">· {p.orders} buyurtma</span> : undefined }))} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
