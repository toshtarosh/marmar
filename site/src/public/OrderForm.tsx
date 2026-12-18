import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ImagePlus, Loader2, PackageSearch, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { errMsg, supabase } from '../lib/supabase';
import { submitOrder } from '../lib/order';
import { useDraft } from '../features/useDraft';
import DraftAttachment from '../features/DraftAttachment';
import { BranchPicker } from '../features/Branches';

function newToken(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); });
}

export default function OrderForm({ productId, initialComment }: { productId?: string; initialComment?: string }) {
  const { t, products, loc, lang, settings } = useSite();
  const dr = useDraft(lang, settings.currency);
  const [token, setToken] = useState(newToken);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [pid, setPid] = useState(productId || dr.draft?.calc?.productId || '');
  const [comment, setComment] = useState(initialComment || '');
  const [files, setFiles] = useState<File[]>([]);
  // rozilik belgisini mijozning o'zi qo'yadi (oldindan belgilanmaydi)
  const [agree, setAgree] = useState(false);
  // spam-botlarga qarshi: ko'rinmas maydon (odam to'ldirmaydi) va forma ochilgan vaqt
  const [hp, setHp] = useState('');
  const openedAt = useRef(Date.now());
  const [branch, setBranch] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (productId) setPid(productId); }, [productId]);
  useEffect(() => { if (initialComment) setComment((c) => c || initialComment); }, [initialComment]);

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
      // bot: ko'rinmas maydon to'ldirilgan — buyurtma yuborilmaydi, xodimlarga bildirishnoma ham ketmaydi
      if (hp.trim()) { await new Promise((r) => setTimeout(r, 1200)); setDone(0); return; }
      // juda tez (2,5 soniyadan oldin) yuborilsa — biroz kutib, keyin yuboriladi (odam uchun sezilmaydi)
      const wait = 2500 - (Date.now() - openedAt.current);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const p = products.find((x) => x.id === pid) || null;
      const full = [dr.commentPrefix(), comment.trim()].filter(Boolean).join('\n\n').slice(0, 3000);
      const r = await submitOrder({
        token, name, phone, comment: full, files, product: p, lang,
        design: dr.draft?.design || null, sill: dr.draft?.sill || null, extra: dr.extraFiles(), branch,
      });
      setDone(r.no);
      dr.done(r.no, phone);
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
        <p className="mt-2 text-[color:var(--ink2)]">{t('order.success_body')} {done > 0 && <b className="n-acc">№{done}</b>}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {done > 0 && <Link to={`/kuzatish?no=${done}`} className="btn-gold"><PackageSearch size={17} />{t('nav.track')}</Link>}
          <button className="btn-ghost" onClick={() => setDone(null)}>OK</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 n-card p-5 sm:p-7">
      <DraftAttachment draft={dr.draft} constructorPath="/konstruktor" sillPath="/padakolnik" onRemoveDesign={dr.removeDesign} onRemoveCalc={dr.removeCalc} onRemoveSill={dr.removeSill} />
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
      {/* ko'rinmas maydon (spam-botlar uchun tuzoq): odamlar ko'rmaydi va to'ldirmaydi */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="of-hp">Leave empty</label>
        <input id="of-hp" name="hp_field" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>
      <BranchPicker value={branch} onChange={setBranch} labelClass="label" />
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
      {/* yuborilgandan keyin nima bo'ladi: javob vaqti, kelishuv, to'lov, muddat (matnlar admin "Matnlar"da) */}
      <div className="border-t border-[color:var(--line)] pt-4">
        <div className="text-[13.5px] font-bold text-[color:var(--ink)]">{t('order.next.title')}</div>
        <ol className="m-next">{['order.next1', 'order.next2', 'order.next3', 'order.next4'].map((k) => <li key={k}>{t(k)}</li>)}</ol>
      </div>
    </form>
  );
}
