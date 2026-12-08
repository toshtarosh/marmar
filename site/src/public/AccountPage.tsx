import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, LogOut, MessageSquare, PackageSearch } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { useSite } from '../lib/site';
import { errMsg, supabase } from '../lib/supabase';
import { dateOnly } from '../lib/format';
import { STATUS_LABEL, type OrderStatus } from '../lib/types';
import Tracker from '../features/Tracker';
import { Navigate } from 'react-router-dom';

interface MyOrder { id: string; no: number; product_name: string; status: OrderStatus; created_at: string }

function normPhone(v: string): string {
  const d = v.replace(/\D/g, '');
  if (d.length === 9) return '+998' + d;
  return '+' + d;
}

export default function AccountPage() {
  const { t, settings, lang } = useSite();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('+998 ');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [wait, setWait] = useState(0);
  // SMS xizmati (Eskiz) hali ulanmagan bo'lsa — xato o'rniga raqam + telefon orqali kuzatish
  const [smsDown, setSmsDown] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const loadMine = useCallback(async (s: Session) => {
    const u = s.user;
    if (!u.phone) return;
    const { data: c } = await supabase.from('site_customers').select('full_name').eq('user_id', u.id).maybeSingle();
    if (!c) await supabase.from('site_customers').insert({ user_id: u.id, phone: '+' + u.phone.replace(/^\+/, '') });
    setName(c?.full_name || '');
    const { data } = await supabase.rpc('site_my_orders');
    setOrders(((data as MyOrder[]) || []));
  }, []);

  useEffect(() => { if (session) loadMine(session); }, [session, loadMine]);

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setErr('');
    const p = normPhone(phone);
    if (p.replace(/\D/g, '').length < 11) return setErr(t('account.phone'));
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: p });
    setBusy(false);
    if (error) {
      const code = (error as { code?: string }).code || '';
      if (code === 'phone_provider_disabled' || code === 'sms_send_failed' || code === 'hook_timeout' || /phone provider|sending (sms|otp|confirmation)|hook/i.test(error.message)) {
        setErr(''); setSmsDown(true); return;
      }
      return setErr(errMsg(error));
    }
    setStep('code'); setWait(60);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: normPhone(phone), token: code.trim(), type: 'sms' });
    setBusy(false);
    if (error) return setErr(errMsg(error));
    setCode(''); setStep('phone');
  };

  const saveName = async () => {
    if (!session) return;
    await supabase.from('site_customers').update({ full_name: name.trim().slice(0, 120) }).eq('user_id', session.user.id);
  };

  if (loading) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="animate-spin n-acc" /></div>;
  // SMS kirish o'chiq — eski havolalar to'g'ridan-to'g'ri buyurtmani kuzatishga o'tadi
  if (!session && !settings.sms_login) return <Navigate to="/kuzatish" replace />;

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{t('account.title')}</h1>

      {!session && (!settings.sms_login || smsDown) && (
        <div className="mt-8 space-y-5">
          <div className="n-card flex gap-3 p-5 text-[15px] leading-relaxed text-[color:var(--ink2)]">
            <PackageSearch size={22} className="n-acc mt-0.5 shrink-0" />
            <p>{t('account.sms_soon')}</p>
          </div>
          <Tracker />
        </div>
      )}

      {!session && settings.sms_login && !smsDown && (
        <div className="mt-8 n-card p-6">
          <p className="mb-5 text-sm text-[color:var(--ink2)]">{t('account.intro')}</p>
          {step === 'phone' ? (
            <form onSubmit={sendCode} className="space-y-4">
              <div><label className="label">{t('account.phone')}</label><input className="field" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              {err && <div className="text-sm text-red-600">{err}</div>}
              <button className="btn-gold w-full" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <MessageSquare size={16} />}{t('account.send_code')}</button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-4">
              <div className="text-sm text-[color:var(--ink2)]">{normPhone(phone)}</div>
              <div><label className="label">{t('account.code')}</label><input className="field text-center text-2xl tracking-[0.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus /></div>
              {err && <div className="text-sm text-red-600">{err}</div>}
              <button className="btn-gold w-full" disabled={busy || code.length < 4}>{busy && <Loader2 size={16} className="animate-spin" />}{t('account.verify')}</button>
              <div className="flex justify-between text-sm">
                <button type="button" className="text-[color:var(--ink2)] hover:text-[color:var(--ink)]" onClick={() => setStep('phone')}>{t('btn.back')}</button>
                <button type="button" className="n-acc disabled:opacity-40" disabled={wait > 0 || busy} onClick={() => sendCode()}>{t('account.resend')}{wait > 0 ? ` (${wait})` : ''}</button>
              </div>
            </form>
          )}
        </div>
      )}

      {session && (
        <div className="mt-8 space-y-6">
          {!session.user.phone ? (
            <p className="n-card p-5 text-sm text-[color:var(--ink2)]">Siz administrator hisobi bilan kirgansiz. Mijoz kabineti uchun avval chiqing.</p>
          ) : (
            <div className="n-card p-5">
              <div className="text-sm text-[color:var(--ink2)]">+{session.user.phone.replace(/^\+/, '')}</div>
              <div className="mt-3 flex gap-2">
                <input className="field" placeholder={t('account.name')} value={name} onChange={(e) => setName(e.target.value)} onBlur={saveName} maxLength={120} />
              </div>
            </div>
          )}
          {session.user.phone && (
            <div>
              <h2 className="mb-3 section-title !text-2xl">{t('account.my_orders')}</h2>
              {orders.length ? (
                <div className="space-y-2">
                  {orders.map((o) => (
                    <div key={o.id} className="flex items-center justify-between n-card !rounded-[16px] p-4">
                      <div><div className="font-semibold text-[color:var(--ink)]">№{o.no} {o.product_name && <span className="font-normal text-[color:var(--ink2)]">· {o.product_name}</span>}</div><div className="text-xs text-[color:var(--ink2)]">{dateOnly(o.created_at)}</div></div>
                      <span className="rounded-full n-soft px-3 py-1 text-xs font-semibold n-acc">{STATUS_LABEL[o.status]?.[lang] || o.status}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-[color:var(--ink2)]">{t('account.no_orders')}</p>}
            </div>
          )}
          <button className="btn-ghost" onClick={() => supabase.auth.signOut()}><LogOut size={16} />{t('account.logout')}</button>
        </div>
      )}
    </div>
  );
}
