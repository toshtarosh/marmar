import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Plus, Trash2 } from 'lucide-react';
import { errMsg, supabase } from '../lib/supabase';
import { cls, dateOnly } from '../lib/format';
import { ROLE_LABEL, ROLE_PERMS, type AdminRole, type AdminUser } from '../lib/types';
import { useAdmin } from './auth';
import { Field, Loading, Modal, PageHeader, Toggle, useConfirm, useToast } from './ui';

const PERM_LABEL: Record<string, string> = {
  content: 'Matn va rasmlar', products: 'Mahsulotlar', orders: 'Buyurtmalar', analytics: 'Statistika',
  settings: 'Sozlamalar', users: 'Administratorlar', audit: 'Audit log',
};

// Supabase Edge Function `admin-users` (service key faqat Supabase ichida)
async function api(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (error) {
    let code = 'Server xatosi';
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j?.error) code = j.error;
    } catch { /* */ }
    throw new Error(code);
  }
  return data;
}

export default function Users() {
  const toast = useToast();
  const { admin: me } = useAdmin();
  const { ask, node } = useConfirm();
  const [list, setList] = useState<AdminUser[] | null>(null);
  const [form, setForm] = useState<{ email: string; full_name: string; password: string; role: AdminRole } | null>(null);
  const [pw, setPw] = useState<{ u: AdminUser; password: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('site_admins').select('*').order('created_at');
    if (error) toast(errMsg(error), 'err');
    setList((data as AdminUser[]) || []);
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const patch = async (u: AdminUser, v: Partial<AdminUser>) => {
    if (u.user_id === me?.user_id) return toast("O'z rolingizni yoki holatingizni o'zgartira olmaysiz", 'err');
    const { error } = await supabase.from('site_admins').update(v).eq('user_id', u.user_id);
    if (error) return toast(errMsg(error), 'err');
    toast('Saqlandi'); load();
  };

  const create = async () => {
    if (!form) return;
    setBusy(true);
    try { await api({ action: 'create', ...form }); toast('Administrator yaratildi'); setForm(null); load(); }
    catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  };

  const resetPw = async () => {
    if (!pw) return;
    setBusy(true);
    try { await api({ action: 'reset_password', user_id: pw.u.user_id, password: pw.password }); toast('Parol yangilandi'); setPw(null); }
    catch (e) { toast(errMsg(e), 'err'); } finally { setBusy(false); }
  };

  const remove = async (u: AdminUser) => {
    if (!await ask(`${u.email} butunlay o'chirilsinmi?`, true)) return;
    try { await api({ action: 'delete', user_id: u.user_id }); toast("O'chirildi"); load(); }
    catch (e) { toast(errMsg(e), 'err'); }
  };

  return (
    <div>
      <PageHeader title="Administratorlar" subtitle="Rollar va ruxsatlar"
        actions={<button className="a-btn" onClick={() => setForm({ email: '', full_name: '', password: '', role: 'order_manager' })}><Plus size={16} />Yangi administrator</button>} />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(ROLE_LABEL) as AdminRole[]).map((r) => (
          <div key={r} className="a-card !p-4">
            <div className="font-semibold">{ROLE_LABEL[r]}</div>
            <div className="mt-2 flex flex-wrap gap-1">{ROLE_PERMS[r].map((p) => <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{PERM_LABEL[p]}</span>)}</div>
          </div>
        ))}
      </div>

      {!list ? <Loading /> : (
        <div className="a-card !p-0">
          <div className="divide-y divide-slate-100">
            {list.map((u) => (
              <div key={u.user_id} className={cls('flex flex-wrap items-center gap-3 p-3', !u.active && 'opacity-60')}>
                <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-sm font-bold text-gold-400">{(u.full_name || u.email).slice(0, 1).toUpperCase()}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{u.full_name || '—'} {u.user_id === me?.user_id && <span className="text-xs font-normal text-slate-400">(siz)</span>}</div>
                  <div className="truncate text-xs text-slate-500">{u.email} · {dateOnly(u.created_at)}</div>
                </div>
                <select className="a-input !w-auto" value={u.role} disabled={u.user_id === me?.user_id} onChange={(e) => patch(u, { role: e.target.value as AdminRole })}>
                  {(Object.keys(ROLE_LABEL) as AdminRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
                <Toggle checked={u.active} disabled={u.user_id === me?.user_id} onChange={(v) => patch(u, { active: v })} label={u.active ? 'Faol' : "O'chirilgan"} />
                <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Parolni tiklash" onClick={() => setPw({ u, password: '' })}><KeyRound size={17} /></button>
                {u.user_id !== me?.user_id && <button className="rounded-lg p-2 text-red-500 hover:bg-red-50" title="O'chirish" onClick={() => remove(u)}><Trash2 size={17} /></button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {form && (
        <Modal open title="Yangi administrator" onClose={() => setForm(null)}
          footer={<><button className="a-btn-o" onClick={() => setForm(null)}>Bekor</button><button className="a-btn" disabled={busy} onClick={create}>Yaratish</button></>}>
          <div className="space-y-3">
            <Field label="Ism familiya"><input className="a-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
            <Field label="Email (login)"><input className="a-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Parol" hint="Kamida 8 belgi. Xodimga xavfsiz yo'l bilan bering."><input className="a-input" type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Field label="Rol">
              <select className="a-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })}>
                {(Object.keys(ROLE_LABEL) as AdminRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </Field>
          </div>
        </Modal>
      )}
      {pw && (
        <Modal open title={`Parolni tiklash: ${pw.u.email}`} onClose={() => setPw(null)}
          footer={<><button className="a-btn-o" onClick={() => setPw(null)}>Bekor</button><button className="a-btn" disabled={busy || pw.password.length < 8} onClick={resetPw}>Saqlash</button></>}>
          <Field label="Yangi parol (kamida 8 belgi)"><input className="a-input" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></Field>
        </Modal>
      )}
      {node}
    </div>
  );
}
