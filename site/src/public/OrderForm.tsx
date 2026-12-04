import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { ORDER_BUCKET, errMsg, supabase } from '../lib/supabase';
import { safeFileName, shrinkForUpload } from '../lib/image';
import { trackingIds } from '../lib/tracking';

function newToken(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); });
}

export default function OrderForm({ productId }: { productId?: string }) {
  const { t, products, loc, lang } = useSite();
  const [token, setToken] = useState(newToken);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [pid, setPid] = useState(productId || '');
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [agree, setAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (productId) setPid(productId); }, [productId]);

  // ro'yxatdan o'tgan mijoz bo'lsa — ism va telefonni to'ldiramiz
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user;
      if (!u?.phone) return;
      setPhone((p) => (p.trim() === '+998' ? '+' + u.phone : p));
      const { data: c } = await supabase.from('site_customers').select('full_name').eq('user_id', u.id).maybeSingle();
      if (c?.full_name) setName((n) => n || c.full_name);
    });
  }, []);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok = Array.from(list).filter((f) => /^image\//.test(f.type) || f.type === 'application/pdf').filter((f) => f.size < 15_000_000);
    setFiles((cur) => [...cur, ...ok].slice(0, 6));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) return setErr(t('order.name'));
    if (phone.replace(/\D/g, '').length < 9) return setErr(t('order.phone'));
    if (!agree) return setErr(t('order.consent'));
    setBusy(true);
    try {
      const paths: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const blob = f.type === 'application/pdf' ? f : await shrinkForUpload(f);
        const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/jpeg' ? 'jpg' : undefined;
        const path = `incoming/${token}/${i + 1}-${safeFileName(f.name, ext)}`;
        const { error } = await supabase.storage.from(ORDER_BUCKET).upload(path, blob, { contentType: blob.type || f.type, upsert: false });
        if (error && !/exists|Duplicate/i.test(error.message)) throw error;
        paths.push(path);
      }
      const p = products.find((x) => x.id === pid);
      const ids = trackingIds();
      const { data, error } = await supabase.rpc('site_submit_order', {
        p: {
          client_token: token, name: name.trim(), phone: phone.trim(), product_id: p?.id || null,
          product_name: p ? p.name_uz : '', comment: comment.trim(), attachments: paths, lang,
          visitor_id: ids.visitor_id, session_id: ids.session_id,
        },
      });
      if (error) throw error;
      setDone((data as { no: number }).no);
      setFiles([]); setComment(''); setToken(newToken());
    } catch (e2) {
      setErr(errMsg(e2) || t('order.error'));
    } finally {
      setBusy(false);
    }
  };

  if (done !== null) {
    return (
      <div className="rounded-2xl n-card p-8 text-center">
        <CheckCircle2 className="mx-auto n-acc" size={48} />
        <h3 className="mt-4 section-title !text-2xl">{t('order.success_title')}</h3>
        <p className="mt-2 text-[color:var(--ink2)]">{t('order.success_body')} <b className="n-acc">№{done}</b></p>
        <button className="btn-ghost mt-6" onClick={() => setDone(null)}>OK</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 n-card p-5 sm:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="of-name">{t('order.name')} *</label>
          <input id="of-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
        </div>
        <div>
          <label className="label" htmlFor="of-phone">{t('order.phone')} *</label>
          <input id="of-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="of-prod">{t('order.product')}</label>
        <select id="of-prod" className="field" value={pid} onChange={(e) => setPid(e.target.value)}>
          <option value="">{t('order.product_none')}</option>
          {products.map((p) => <option key={p.id} value={p.id}>{loc(p, 'name')}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="of-com">{t('order.comment')}</label>
        <textarea id="of-com" className="field min-h-[110px]" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('order.comment_ph')} maxLength={3000} />
      </div>
      <div>
        <span className="label">{t('order.files')}</span>
        <div className="flex flex-wrap gap-2">
          {files.map((f, i) => (
            <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl bg-[#f1f4f6]">
              {/^image\/(jpeg|png|webp)/.test(f.type) ? <img src={previews[i]} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center p-1 text-center text-[10px] text-[color:var(--ink2)]">{f.name}</div>}
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white" aria-label="O'chirish"><X size={14} /></button>
            </div>
          ))}
          {files.length < 6 && (
            <button type="button" onClick={() => fileRef.current?.click()} className="grid h-20 w-20 place-items-center rounded-xl n-soft text-[color:var(--ink2)]"><ImagePlus size={22} /></button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-[color:var(--ink2)]">{t('order.files_hint')}</p>
        <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </div>
      <label className="flex items-start gap-3 text-sm text-[color:var(--ink2)]">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[color:var(--acc)]" />
        {t('order.consent')}
      </label>
      {err && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{err}</div>}
      <button type="submit" disabled={busy} className="btn-gold w-full !py-3.5 text-base">
        {busy ? <><Loader2 size={18} className="animate-spin" />{t('order.sending')}</> : t('order.send')}
      </button>
    </form>
  );
}
