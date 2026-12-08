import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, ImagePlus, Loader2, MapPin, PackageSearch, Phone, Send, X } from 'lucide-react';
import { useSite } from '../../lib/site';
import { errMsg } from '../../lib/supabase';
import { newClientToken, submitOrder } from '../../lib/order';
import { phoneHref, telegramHref } from '../../lib/format';
import Landscape from '../Landscape';
import { useDraft } from '../../features/useDraft';
import Branches, { BranchPicker } from '../../features/Branches';
import DraftAttachment from '../../features/DraftAttachment';
import { SEASON } from '../season';

/** "Aloqa" bo'limi: tezkor aloqa, ariza va biz haqimizda */
export default function Order() {
  const { t, products, loc, lang, settings, sections, block } = useSite();
  const [q] = useSearchParams();
  const dr = useDraft(lang, settings.currency);
  const [token, setToken] = useState(newClientToken);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [pid, setPid] = useState(q.get('product') || dr.draft?.calc?.productId || '');
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [agree, setAgree] = useState(true);
  const [branch, setBranch] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { const x = q.get('product'); if (x) setPid(x); }, [q]);
  // konstruktor yoki kalkulyatordan kelganda — to'g'ridan-to'g'ri ariza formasiga
  useEffect(() => {
    if (!dr.draft?.design && !dr.draft?.calc && !dr.draft?.sill) return;
    const tm = setTimeout(() => document.getElementById('ariza')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const product = products.find((p) => p.id === pid) || null;
  const contact = block(sections.find((s) => s.key === 'app_contact'));
  const story = block(sections.find((s) => s.key === 'app_story'));
  const address = lang === 'ru' ? settings.address_ru : settings.address_uz;
  const hours = lang === 'ru' ? settings.hours_ru : settings.hours_uz;
  const mapHref = settings.map_link || (address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : '');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) return setErr(t('order.name'));
    if (phone.replace(/\D/g, '').length < 9) return setErr(t('order.phone'));
    if (!agree) return setErr(t('order.consent'));
    setBusy(true);
    try {
      const full = [dr.commentPrefix(), comment.trim()].filter(Boolean).join('\n\n').slice(0, 3000);
      const r = await submitOrder({ token, name, phone, comment: full, files, product, lang, design: dr.draft?.design || null, sill: dr.draft?.sill || null, extra: dr.extraFiles(), branch });
      setDone(r.no); dr.done(r.no, phone); setFiles([]); setComment(''); setToken(newClientToken());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e2) {
      setErr(errMsg(e2) || t('order.error'));
    } finally { setBusy(false); }
  };

  if (done !== null) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-[color:var(--acc)] text-white"><CheckCircle2 size={48} /></div>
        <h1 className="n-title mt-6">{t('order.success_title')}</h1>
        <p className="n-muted mt-3">{t('order.success_body')}</p>
        <div className="n-acc mt-2 text-[40px] font-extrabold">№{done}</div>
        <Link to={`/kuzatish?no=${done}`} className="n-btn mt-8 w-full max-w-[260px]"><PackageSearch size={18} />{t('nav.track')}</Link>
        <button className="n-btn-soft mt-3 w-full max-w-[260px]" onClick={() => setDone(null)}>OK</button>
      </div>
    );
  }

  return (
    <div className="pt-1">
      <div className="relative mx-3 overflow-hidden rounded-[28px]" style={{ boxShadow: 'var(--shadow)' }}>
        <Landscape season={SEASON} className="h-[150px]" particles={false} />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-white/85 to-transparent px-5 pb-4 pt-10">
          <h1 className="n-title text-[27px]">{contact.title || t('app.tab.contact')}</h1>
        </div>
      </div>
      {contact.subtitle && <p className="n-muted mx-5 mt-3 text-[15px] leading-relaxed">{contact.subtitle}</p>}

      {/* tezkor aloqa */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 px-4">
        {settings.phones[0] && <a href={phoneHref(settings.phones[0])} className="n-btn"><Phone size={18} />{t('app.quick.call')}</a>}
        {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="n-btn-ghost"><Send size={18} />Telegram</a>}
      </div>

      {settings.branches.some((b) => b.name_uz) ? (
        <>
          {settings.phones.length > 0 && (
            <div className="n-card mx-4 mt-4 divide-y divide-[color:var(--line)] px-4">
              {settings.phones.map((p) => (
                <a key={p} href={phoneHref(p)} className="flex items-center gap-3 py-3.5"><Phone size={18} className="n-acc shrink-0" /><span className="text-[16px] font-bold">{p}</span></a>
              ))}
            </div>
          )}
          <Branches compact className="mx-4 mt-4" />
        </>
      ) : (address || hours || settings.phones.length > 0) && (
        <div className="n-card mx-4 mt-4 divide-y divide-[color:var(--line)] px-4">
          {settings.phones.map((p) => (
            <a key={p} href={phoneHref(p)} className="flex items-center gap-3 py-3.5"><Phone size={18} className="n-acc shrink-0" /><span className="text-[16px] font-bold">{p}</span></a>
          ))}
          {address && (
            <a href={mapHref || undefined} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 py-3.5">
              <MapPin size={18} className="n-acc mt-0.5 shrink-0" />
              <span className="min-w-0"><span className="block text-[15px] font-semibold">{address}</span>{mapHref && <span className="n-acc text-[13px] font-bold">{t('app.map')}</span>}</span>
            </a>
          )}
          {hours && <div className="flex items-start gap-3 py-3.5"><Clock size={18} className="n-acc mt-0.5 shrink-0" /><span className="whitespace-pre-line text-[14px]">{hours}</span></div>}
        </div>
      )}

      {/* ariza */}
      <form id="ariza" onSubmit={submit} className="n-card mx-4 mt-6 space-y-4 p-5">
        <div>
          <div className="n-h2 !text-[21px]">{t('app.form')}</div>
          <p className="n-muted mt-1 text-[13px]">{t('order.subtitle')}</p>
        </div>
        <DraftAttachment draft={dr.draft} constructorPath="/konstruktor" sillPath="/padakolnik" onRemoveDesign={dr.removeDesign} onRemoveCalc={dr.removeCalc} onRemoveSill={dr.removeSill} />
        <div><label className="n-label" htmlFor="ao-name">{t('order.name')} *</label><input id="ao-name" className="n-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} /></div>
        <div><label className="n-label" htmlFor="ao-phone">{t('order.phone')} *</label><input id="ao-phone" className="n-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} /></div>
        <BranchPicker value={branch} onChange={setBranch} />
        <div>
          <label className="n-label" htmlFor="ao-prod">{t('order.product')}</label>
          <select id="ao-prod" className="n-input" value={pid} onChange={(e) => setPid(e.target.value)}>
            <option value="">{t('order.product_none')}</option>
            {products.map((p) => <option key={p.id} value={p.id}>{loc(p, 'name')}</option>)}
          </select>
        </div>
        <div><label className="n-label" htmlFor="ao-com">{t('order.comment')}</label><textarea id="ao-com" className="n-input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('order.comment_ph')} maxLength={3000} /></div>
        <div>
          <span className="n-label">{t('order.files')}</span>
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={i} className="relative h-20 w-20 overflow-hidden rounded-2xl ring-1 ring-[color:var(--line)]">
                {/^image\/(jpeg|png|webp)/.test(f.type) ? <img src={previews[i]} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center bg-[#f1f4f6] p-1 text-center text-[10px]">{f.name}</div>}
                <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" aria-label="O'chirish"><X size={13} /></button>
              </div>
            ))}
            {files.length < 6 && <button type="button" onClick={() => fileRef.current?.click()} className="n-soft grid h-20 w-20 place-items-center rounded-2xl text-[color:var(--acc-d)]" aria-label={t('order.files')}><ImagePlus size={24} /></button>}
          </div>
          <p className="n-muted mt-1.5 text-[12px]">{t('order.files_hint')}</p>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => {
            const ok = Array.from((e.target.files || []) as ArrayLike<File>).filter((f: File) => (/^image\//.test(f.type) || f.type === 'application/pdf') && f.size < 15_000_000);
            setFiles((c) => [...c, ...ok].slice(0, 6)); e.target.value = '';
          }} />
        </div>
        <label className="flex items-start gap-3 text-[13px] leading-snug text-[color:var(--ink2)]">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[color:var(--acc)]" />{t('order.consent')}
        </label>
        {err && <div className="rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700">{err}</div>}
        <button type="submit" disabled={busy} className="n-btn w-full">
          {busy ? <><Loader2 size={18} className="animate-spin" />{t('order.sending')}</> : t('order.send')}
        </button>
      </form>

      {(story.title || story.body) && (
        <div className="n-card mx-4 mt-6 p-5">
          <div className="n-h2 !text-[21px]">{story.title || t('app.about')}</div>
          {story.body && <p className="n-muted mt-2 whitespace-pre-line text-[15px] leading-[1.7]">{story.body}</p>}
        </div>
      )}
    </div>
  );
}
