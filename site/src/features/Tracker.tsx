import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarClock, Check, Hammer, Handshake, Loader2, PackageCheck, PenLine, Search, XCircle } from 'lucide-react';
import { useSite } from '../lib/site';
import { errMsg, supabase } from '../lib/supabase';
import { cls, dateOnly } from '../lib/format';
import { readLastOrder, saveLastOrder } from './orderDraft';

interface Lookup {
  no: number; status: string; created_at: string; product: string; has_design: boolean; kind?: string; sill_rows?: number | null;
  history: { status: string; at: string }[];
  sale: null | {
    cancelled: boolean; design: string | null; design_at: string | null; install_needed: boolean; install: string | null;
    install_date: string | null; install_at: string | null; ready: string | null; handover: string | null;
  };
}

const ORDER = ['new', 'accepted', 'contacted', 'estimating', 'production', 'ready', 'installed', 'completed'];

function stages(r: Lookup) {
  const idx = ORDER.indexOf(r.status);
  const at = (...ss: string[]) => r.history.find((h) => ss.includes(h.status))?.at || null;
  const s = r.sale;
  if (r.kind === 'sill') {
    // padakolnik: dizayn va o'rnatish yo'q — tayyorlash, tayyor, mijozga topshirish
    const sl = [
      { key: 's1', icon: Check, done: true, at: r.created_at as string | null },
      { key: 's2', icon: Handshake, done: idx >= 1 || Boolean(s), at: at('accepted', 'contacted', 'estimating') },
      { key: 's3_sill', icon: Hammer, done: idx >= 4 || Boolean(s), at: at('production') },
      { key: 's4', icon: PackageCheck, done: idx >= 5 || Boolean(s?.handover), at: at('ready') },
      { key: 's5_sill', icon: Check, done: idx >= 6 || Boolean(s?.handover), at: at('installed', 'completed') || s?.handover || null },
    ];
    for (let i = sl.length - 2; i >= 0; i--) if (sl[i + 1].done) sl[i].done = true;
    return sl;
  }
  const st = [
    { key: 's1', icon: Check, done: true, at: r.created_at as string | null },
    { key: 's2', icon: Handshake, done: idx >= 1 || Boolean(s), at: at('accepted', 'contacted', 'estimating') },
    { key: 's3', icon: PenLine, done: idx >= 4 || Boolean(s && (s.design === 'work' || s.design === 'done')), at: at('production') },
    { key: 's4', icon: PackageCheck, done: idx >= 5 || s?.design === 'done', at: at('ready') || s?.design_at || null },
    { key: 's5', icon: Hammer, done: idx >= 6 || s?.install === 'done' || Boolean(s?.handover), at: at('installed', 'completed') || s?.install_at || s?.handover || null },
  ];
  // bosqichlar ketma-ket: keyingisi bajarilgan bo'lsa, oldingisi ham bajarilgan
  for (let i = st.length - 2; i >= 0; i--) if (st[i + 1].done) st[i].done = true;
  return st;
}

export default function Tracker() {
  const { t } = useSite();
  const [q] = useSearchParams();
  const last = readLastOrder();
  const [no, setNo] = useState(q.get('no') || (last ? String(last.no) : ''));
  const [phone, setPhone] = useState(last?.phone || '+998 ');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<Lookup | null>(null);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    setErr(''); setRes(null);
    const n = Number(no.replace(/\D/g, ''));
    if (!n || phone.replace(/\D/g, '').length < 9) { setErr(t('track.sub')); return; }
    setBusy(true);
    const { data, error } = await supabase.rpc('site_order_lookup', { p_no: n, p_phone: phone });
    setBusy(false);
    if (error) { setErr(/NOT_FOUND/.test(error.message) ? t('track.not_found') : errMsg(error)); return; }
    setRes(data as Lookup);
    saveLastOrder(n, phone);
  };

  const cancelled = res && (res.status === 'cancelled' || res.sale?.cancelled);
  const st = res ? stages(res) : [];
  const current = st.findIndex((x) => !x.done);
  const installDate = res?.kind !== 'sill' && res?.sale?.install_needed && res.sale.install_date && !st[4]?.done ? res.sale.install_date : null;
  const readyDate = res?.kind === 'sill' && res.sale?.ready && !st[3]?.done ? res.sale.ready : null;

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="n-card space-y-3 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="n-label" htmlFor="tr-no">{t('track.no')}</label>
            <input id="tr-no" className="n-input" value={no} onChange={(e) => setNo(e.target.value)} inputMode="numeric" placeholder="1024" maxLength={10} />
          </div>
          <div>
            <label className="n-label" htmlFor="tr-ph">{t('track.phone')}</label>
            <input id="tr-ph" className="n-input" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
          </div>
        </div>
        {err && <div className="rounded-[14px] bg-red-50/90 px-4 py-3 text-[14px] text-red-700">{err}</div>}
        <button type="submit" className="n-btn w-full" disabled={busy}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}{t('track.btn')}
        </button>
      </form>

      {res && (
        <div className="n-card p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="n-serif text-[26px] font-semibold">№{res.no}</div>
            <div className="n-muted text-[13px]">{dateOnly(res.created_at)}</div>
          </div>
          {res.product && <div className="mt-0.5 text-[15px] font-semibold">{res.product}</div>}
          {res.kind === 'sill'
            ? <div className="n-acc mt-1 text-[13px] font-bold">▭ {t('track.sill')}{res.sill_rows ? ` · ${res.sill_rows} ${t('sill.win')}` : ''}</div>
            : res.has_design && <div className="n-acc mt-1 text-[13px] font-bold">✦ {t('track.design')}</div>}

          {cancelled ? (
            <div className="mt-5 flex items-center gap-2 rounded-[16px] bg-red-50/90 px-4 py-3 font-semibold text-red-700"><XCircle size={18} />{t('track.cancelled')}</div>
          ) : (
            <ol className="g-steps mt-6">
              {st.map((s, i) => (
                <li key={s.key} className={cls(s.done && 'done', i === current && 'now')}>
                  <span className="g-dot"><s.icon size={16} /></span>
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold">{t(`track.${s.key}`)}</div>
                    {s.done && s.at && <div className="n-muted text-[12.5px]">{dateOnly(s.at)}</div>}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {readyDate && (
            <div className="mt-5 flex items-center gap-2 rounded-[16px] n-soft px-4 py-3 text-[14px] font-semibold">
              <CalendarClock size={18} className="n-acc" />{t('track.ready_on')}: {dateOnly(readyDate)}
            </div>
          )}
          {installDate && (
            <div className="mt-5 flex items-center gap-2 rounded-[16px] n-soft px-4 py-3 text-[14px] font-semibold">
              <CalendarClock size={18} className="n-acc" />{t('track.install_on')}: {dateOnly(installDate)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
