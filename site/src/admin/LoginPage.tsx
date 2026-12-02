import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { BASE, errMsg, supabase } from '../lib/supabase';
import { useAdmin } from './auth';

export default function LoginPage() {
  const { session, refresh, signOut } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [hasAdmins, setHasAdmins] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'login' | 'setup'>('login');

  useEffect(() => {
    supabase.rpc('site_has_admins').then(({ data, error }) => {
      if (error) { setErr(/site_has_admins/.test(error.message) ? "Bazada migratsiyalar ishga tushirilmagan" : errMsg(error)); return; }
      setHasAdmins(Boolean(data));
      if (!data) setMode('setup');
    });
  }, []);

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setBusy(false); return setErr(errMsg(error)); }
    await supabase.rpc('site_log_login');
    await refresh();
    setBusy(false);
  };

  // Birinchi administrator: ro'yxatdan o'tish + super admin bo'lish
  const setup = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setInfo('');
    if (password.length < 8) return setErr("Parol kamida 8 belgidan iborat bo'lsin");
    setBusy(true);
    try {
      const s = (await supabase.auth.getSession()).data.session;
      if (s) {
        // allaqachon kirgan foydalanuvchi — o'zini bosh admin qiladi
        const { error } = await supabase.rpc('site_claim_first_admin', { p_name: name.trim() });
        if (error) throw error;
      } else {
        // email xatisiz, tasdiqlangan hisob server tomonida yaratiladi
        const { error } = await supabase.functions.invoke('first-admin', { body: { email: email.trim(), password, full_name: name.trim() } });
        if (error) {
          let code = errMsg(error);
          try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) code = errMsg(j.error); } catch { /* */ }
          throw new Error(code);
        }
        const l = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (l.error) throw l.error;
      }
      await supabase.rpc('site_log_login');
      await refresh();
    } catch (e2) {
      setErr(errMsg(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_top,#1c1c21,#0b0b0c)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="font-display text-4xl font-bold tracking-[0.2em] text-gold-400">MARMAR</div>
          <div className="mt-1 text-xs uppercase tracking-[0.3em] text-white/40">Boshqaruv paneli</div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-2xl">
          {session && hasAdmins && (
            <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {session.user.email || session.user.phone} hisobida administrator huquqi yo'q.
              <button className="ml-1 font-semibold underline" onClick={signOut}>Chiqish</button>
            </div>
          )}
          {mode === 'setup' && hasAdmins === false ? (
            <form onSubmit={setup} className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900"><ShieldCheck size={18} className="text-emerald-600" />Bosh administratorni yaratish</div>
              <p className="text-xs text-slate-500">Hali birorta administrator yo'q. Birinchi yaratilgan hisob SUPER ADMIN bo'ladi.</p>
              <input className="a-input" placeholder="Ism familiya" value={name} onChange={(e) => setName(e.target.value)} required />
              <input className="a-input" type="email" placeholder="Email (login)" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required={!session} disabled={Boolean(session)} />
              <input className="a-input" type="password" placeholder="Parol (kamida 8 belgi)" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required={!session} disabled={Boolean(session)} />
              {err && <div className="text-sm text-red-600">{err}</div>}
              {info && <div className="rounded-lg bg-sky-50 p-3 text-xs text-sky-800">{info}</div>}
              <button className="a-btn w-full !py-2.5" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Yaratish va kirish</button>
            </form>
          ) : (
            <form onSubmit={login} className="space-y-3">
              <div className="text-sm font-bold text-slate-900">Tizimga kirish</div>
              <input className="a-input" type="email" placeholder="Email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="a-input" type="password" placeholder="Parol" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              {err && <div className="text-sm text-red-600">{err}</div>}
              <button className="a-btn w-full !py-2.5" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}Kirish</button>
            </form>
          )}
        </div>
        <a href={BASE} className="mt-5 block text-center text-xs text-white/40 hover:text-white/70">← Saytga qaytish</a>
      </div>
    </div>
  );
}
