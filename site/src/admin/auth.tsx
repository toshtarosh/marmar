import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { ROLE_PERMS, type AdminUser, type Perm } from '../lib/types';

interface AdminCtx {
  loading: boolean;
  session: Session | null;
  admin: AdminUser | null;
  can: (p: Perm) => boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AdminCtx | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const loadAdmin = useCallback(async (s: Session | null) => {
    if (!s) { setAdmin(null); return; }
    const { data } = await supabase.from('site_admins').select('*').eq('user_id', s.user.id).maybeSingle();
    setAdmin(data && (data as AdminUser).active ? (data as AdminUser) : null);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await loadAdmin(data.session);
      if (alive) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') setAdmin(null);
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') loadAdmin(s);
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, [loadAdmin]);

  const can = useCallback((p: Perm) => Boolean(admin && ROLE_PERMS[admin.role]?.includes(p)), [admin]);

  const value: AdminCtx = {
    loading, session, admin, can,
    refresh: async () => { const { data } = await supabase.auth.getSession(); setSession(data.session); await loadAdmin(data.session); },
    signOut: async () => { await supabase.auth.signOut(); setAdmin(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin(): AdminCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('AdminAuthProvider missing');
  return c;
}
