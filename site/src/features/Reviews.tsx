import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2, MessageSquarePlus, Quote, Star } from 'lucide-react';
import { useSite } from '../lib/site';
import { errMsg, supabase } from '../lib/supabase';
import { trackingIds } from '../lib/tracking';
import { cls, dateOnly } from '../lib/format';
import type { Review } from '../lib/types';

export function Stars({ value, size = 16, onPick }: { value: number; size?: number; onPick?: (v: number) => void }) {
  return (
    <span className="inline-flex items-center gap-0.5" role={onPick ? 'radiogroup' : 'img'} aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const icon = <Star size={size} className={i <= value ? 'g-star on' : 'g-star'} />;
        return onPick
          ? <button key={i} type="button" role="radio" aria-checked={i === value} aria-label={`${i}`} onClick={() => onPick(i)} className="grid h-10 w-10 place-items-center">{icon}</button>
          : <span key={i}>{icon}</span>;
      })}
    </span>
  );
}

export function ReviewCard({ r }: { r: Review }) {
  const { t } = useSite();
  return (
    <figure className="n-card flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <Stars value={r.rating} />
        <span className="n-muted text-[12px]">{dateOnly(r.created_at)}</span>
      </div>
      <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed">
        <Quote size={18} className="n-acc mb-1 opacity-70" />{r.body}
      </blockquote>
      <figcaption className="mt-4 text-[14px] font-bold">{r.name}</figcaption>
      {r.reply && (
        <div className="mt-3 rounded-[14px] bg-white/55 p-3 text-[13.5px] leading-snug">
          <div className="n-acc text-[11px] font-bold uppercase tracking-[.12em]">{t('rev.reply')}</div>
          <div className="mt-1">{r.reply}</div>
        </div>
      )}
    </figure>
  );
}

export function ReviewForm({ onDone }: { onDone?: () => void }) {
  const { t, lang } = useSite();
  const [name, setName] = useState('');
  const [body, setBody] = useState('');
  const [rating, setRating] = useState(5);
  const [no, setNo] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) return setErr(t('rev.name'));
    if (body.trim().length < 10) return setErr(errMsg('BAD_TEXT'));
    setBusy(true);
    const { error } = await supabase.rpc('site_review_submit', {
      p: { name: name.trim(), body: body.trim(), rating, order_no: no.trim(), lang, visitor_id: trackingIds().visitor_id },
    });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setOk(true);
    onDone?.();
  };

  if (ok) {
    return (
      <div className="n-card p-6 text-center">
        <CheckCircle2 className="n-acc mx-auto" size={40} />
        <p className="mt-3 text-[15px] font-semibold">{t('rev.thanks')}</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="n-card space-y-3 p-4 sm:p-6">
      <div>
        <span className="n-label">{t('rev.rating')}</span>
        <Stars value={rating} size={26} onPick={setRating} />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="n-label" htmlFor="rv-name">{t('rev.name')}</label>
          <input id="rv-name" className="n-input" value={name} maxLength={60} autoComplete="name" onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="n-label" htmlFor="rv-no">{t('rev.order_no')}</label>
          <input id="rv-no" className="n-input" value={no} maxLength={10} inputMode="numeric" onChange={(e) => setNo(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="n-label" htmlFor="rv-body">{t('rev.text')}</label>
        <textarea id="rv-body" className="n-input" rows={4} value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} />
      </div>
      {err && <div className="rounded-[14px] bg-red-50/90 px-4 py-3 text-[14px] text-red-700">{err}</div>}
      <button className="n-btn w-full" disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" />}{t('rev.send')}</button>
    </form>
  );
}

/** Reyting + sharhlar + "Fikr qoldirish" */
export function ReviewsBlock({ limit = 6, link = true, className }: { limit?: number; link?: boolean; className?: string }) {
  const { reviews, t } = useSite();
  // ustaxonadan yuborilgan havola (/sharhlar?yoz=1) — forma darrov ochiq turadi
  const [form, setForm] = useState(() => !link && new URLSearchParams(location.search).has('yoz'));
  const items = reviews.items.slice(0, limit);
  return (
    <section className={className}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="n-h2 !text-[26px] sm:!text-[34px]">{t('rev.title')}</h2>
          {reviews.count > 0 && (
            <div className="mt-1.5 flex items-center gap-2 text-[14px] font-semibold">
              <Stars value={Math.round(reviews.avg || 0)} /><span>{(reviews.avg || 0).toFixed(1)}</span>
              <span className="n-muted">· {reviews.count} {t('rev.count')}</span>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {link && reviews.count > limit && <Link to="/sharhlar" className="n-btn-ghost !min-h-[44px]">{t('rev.all')}<ArrowRight size={16} /></Link>}
          <button type="button" className={cls('n-btn !min-h-[44px]', form && '!opacity-70')} onClick={() => setForm((v) => !v)}><MessageSquarePlus size={17} />{t('rev.leave')}</button>
        </div>
      </div>
      {form && <div className="mb-4"><ReviewForm /></div>}
      {items.length
        ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((r) => <ReviewCard key={r.id} r={r} />)}</div>
        : !form && <p className="n-card n-muted p-6 text-center text-[15px]">{t('rev.first')}</p>}
    </section>
  );
}
