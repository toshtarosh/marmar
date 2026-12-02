import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Loader2, Phone, Send, X } from 'lucide-react';
import { useSite } from '../../lib/site';
import { errMsg } from '../../lib/supabase';
import { newClientToken, submitOrder } from '../../lib/order';
import { phoneHref, telegramHref } from '../../lib/format';
import { Eyebrow } from '../ui';

export default function Order() {
  const { t, products, loc, lang, settings } = useSite();
  const [q] = useSearchParams();
  const [token, setToken] = useState(newClientToken);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [pid, setPid] = useState(q.get('product') || '');
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [agree, setAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const x = q.get('product'); if (x) setPid(x); }, [q]);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const product = products.find((p) => p.id === pid) || null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) return setErr(t('order.name'));
    if (phone.replace(/\D/g, '').length < 9) return setErr(t('order.phone'));
    if (!agree) return setErr(t('order.consent'));
    setBusy(true);
    try {
      const r = await submitOrder({ token, name, phone, comment, files, product, lang });
      setDone(r.no); setFiles([]); setComment(''); setToken(newClientToken());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e2) {
      setErr(errMsg(e2) || t('order.error'));
    } finally { setBusy(false); }
  };

  if (done !== null) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center">
        <div className="jade-grad grid h-24 w-24 animate-scale-in place-items-center rounded-full text-white shadow-jade"><CheckCircle2 size={48} /></div>
        <h1 className="mt-6 font-display text-[32px] font-semibold leading-tight text-ink-900">{t('order.success_title')}</h1>
        <p className="mt-3 text-ink-600">{t('order.success_body')}</p>
        <div className="gold-text mt-2 font-display text-[48px] font-bold">№{done}</div>
        <button className="ap-btn-ghost mt-8" onClick={() => setDone(null)}>OK</button>
      </div>
    );
  }

  return (
    <div className="px-4 pt-6">
      <div className="px-1">
        <Eyebrow>{t('app.tab.order')}</Eyebrow>
        <h1 className="ap-title mt-2">{t('order.title')}</h1>
        <p className="mt-2 text-[14px] text-ink-500">{t('order.subtitle')}</p>
      </div>

      {(settings.phones[0] || settings.telegram) && (
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="ap-btn-jade !px-3 !text-[14px]"><Phone size={17} />{t('btn.call')}</a>}
          {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="ap-btn-ghost !px-3 !text-[14px]"><Send size={17} />Telegram</a>}
        </div>
      )}

      <form onSubmit={submit} className="ap-card marble-card mt-5 space-y-4 p-5">
        <div><label className="ap-label" htmlFor="ao-name">{t('order.name')} *</label><input id="ao-name" className="ap-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} /></div>
        <div><label className="ap-label" htmlFor="ao-phone">{t('order.phone')} *</label><input id="ao-phone" className="ap-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} /></div>
        <div>
          <label className="ap-label" htmlFor="ao-prod">{t('order.product')}</label>
          <select id="ao-prod" className="ap-input" value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">{t('order.product_none')}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{loc(p, 'name')}</option>)}
          </select>
        </div>
        <div><label className="ap-label" htmlFor="ao-com">{t('order.comment')}</label><textarea id="ao-com" className="ap-input min-h-[110px]" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('order.comment_ph')} maxLength={3000} /></div>
        <div>
          <span className="ap-label">{t('order.files')}</span>
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={i} className="relative h-20 w-20 overflow-hidden rounded-2xl ring-1 ring-marble-300">
                {/^image\/(jpeg|png|webp)/.test(f.type) ? <img src={previews[i]} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center bg-marble-100 p-1 text-center text-[10px] text-ink-500">{f.name}</div>}
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink-900/70 text-white" aria-label="O'chirish"><X size={13} /></button>
              </div>
            ))}
            {files.length < 6 && <button type="button" onClick={() => fileRef.current?.click()} className="grid h-20 w-20 place-items-center rounded-2xl border-2 border-dashed border-gold-400/60 bg-white text-gold-600"><ImagePlus size={24} /></button>}
          </div>
          <p className="mt-1.5 text-[12px] text-ink-400">{t('order.files_hint')}</p>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => {
            const ok = Array.from((e.target.files || []) as ArrayLike<File>).filter((f: File) => (/^image\//.test(f.type) || f.type === 'application/pdf') && f.size < 15_000_000);
            setFiles((c) => [...c, ...ok].slice(0, 6)); e.target.value = '';
          }} />
        </div>
        <label className="flex items-start gap-3 text-[13px] leading-snug text-ink-600">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#0d6d4e]" />{t('order.consent')}
        </label>
        {err && <div className="rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700 ring-1 ring-red-100">{err}</div>}
        <button type="submit" disabled={busy} className="ap-btn-gold w-full !py-4 !text-[16px]">
          {busy ? <><Loader2 size={18} className="animate-spin" />{t('order.sending')}</> : t('order.send')}
        </button>
      </form>
    </div>
  );
}
