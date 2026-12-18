import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3, Bell, ExternalLink, FileText, Image as ImageIcon, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Newspaper, Package, Settings,
  ShieldCheck, ShoppingBag, Smartphone, Users as UsersIcon, X, BookOpen, Images,
} from 'lucide-react';
import { BASE, supabase } from '../lib/supabase';
import { cls, dateTime } from '../lib/format';
import { ROLE_LABEL, type Perm } from '../lib/types';
import { useAdmin } from './auth';
import { useToast } from './ui';

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; perm: Perm | null; end?: boolean }[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, perm: 'analytics', end: true },
  { to: '/admin/orders', label: 'Buyurtmalar', icon: ShoppingBag, perm: 'orders' },
  { to: '/admin/visitors', label: 'Tashrifchilar', icon: BarChart3, perm: 'analytics' },
  { to: '/admin/products', label: 'Mahsulotlar', icon: Package, perm: 'products' },
  { to: '/admin/portfolio', label: 'Portfolio', icon: Images, perm: 'products' },
  { to: '/admin/content', label: 'Sayt kontenti', icon: FileText, perm: 'content' },
  { to: '/admin/media', label: 'Rasmlar', icon: ImageIcon, perm: 'content' },
  { to: '/admin/news', label: 'Yangiliklar', icon: Newspaper, perm: 'content' },
  { to: '/admin/pages', label: 'Sahifalar', icon: BookOpen, perm: 'content' },
  { to: '/admin/reviews', label: 'Sharhlar', icon: MessageSquareQuote, perm: 'content' },
  { to: '/admin/settings', label: 'Sozlamalar', icon: Settings, perm: 'settings' },
  { to: '/admin/users', label: 'Administratorlar', icon: UsersIcon, perm: 'users' },
  { to: '/admin/audit', label: 'Audit log', icon: ShieldCheck, perm: 'audit' },
];

interface Notice { id: string; no: number; name: string; at: string }

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18].forEach((d, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i ? 1320 : 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d + 0.16);
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.18);
    });
  } catch { /* */ }
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { admin, can, signOut } = useAdmin();
  const toast = useToast();
  const loc = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => { setDrawer(false); setBellOpen(false); }, [loc.pathname]);

  const loadCount = useCallback(async () => {
    if (!can('orders')) return;
    const { count } = await supabase.from('site_orders').select('id', { count: 'exact', head: true }).eq('status', 'new');
    setNewCount(count || 0);
  }, [can]);

  // Realtime: yangi buyurtma tushganda bildirishnoma
  useEffect(() => {
    if (!can('orders')) return;
    loadCount();
    let settingsSound = true, settingsBrowser = true;
    supabase.from('site_settings').select('value').eq('key', 'main').maybeSingle().then(({ data }) => {
      const n = (data?.value as { notifications?: { sound?: boolean; browser?: boolean } })?.notifications;
      if (n) { settingsSound = n.sound !== false; settingsBrowser = n.browser !== false; }
      if (settingsBrowser && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    });
    const ch = supabase.channel('admin-orders')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'site_orders' }, (payload) => {
        const o = payload.new as { id: string; no: number; name: string; created_at: string };
        setNotices((l) => [{ id: o.id, no: o.no, name: o.name, at: o.created_at }, ...l].slice(0, 20));
        setNewCount((c) => c + 1);
        toast(`Yangi buyurtma №${o.no} — ${o.name}`);
        if (settingsSound) beep();
        if (settingsBrowser && 'Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
          try { new Notification('MARMAR: yangi buyurtma', { body: `№${o.no} — ${o.name}`, icon: BASE + 'favicon.png' }); } catch { /* */ }
        }
        window.dispatchEvent(new CustomEvent('marmar:new-order'));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'site_orders' }, () => loadCount())
      .subscribe();
    const iv = setInterval(loadCount, 60000);
    return () => { supabase.removeChannel(ch); clearInterval(iv); };
  }, [can, loadCount, toast]);

  // tasdiq kutayotgan sharhlar soni
  const [pendingReviews, setPendingReviews] = useState(0);
  useEffect(() => {
    if (!can('content')) return;
    const load = () => supabase.from('site_reviews').select('id', { count: 'exact', head: true }).eq('status', 'pending')
      .then(({ count }) => setPendingReviews(count || 0));
    load();
    const iv = setInterval(load, 120_000);
    return () => clearInterval(iv);
  }, [can, loc.pathname]);

  const items = NAV.filter((n) => !n.perm || can(n.perm));
  const current = items.find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));

  const Side = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 px-5">
        <span className="font-display text-2xl font-bold tracking-[0.18em] text-gold-400">MARMAR</span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white/60">Admin</span>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {items.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cls('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white')}>
            <n.icon size={18} />
            <span className="flex-1">{n.label}</span>
            {n.to === '/admin/orders' && newCount > 0 && <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-granite-950">{newCount}</span>}
            {n.to === '/admin/reviews' && pendingReviews > 0 && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-granite-950">{pendingReviews}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <a href={BASE} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white"><ExternalLink size={16} />Saytni ochish</a>
        <a href={BASE + 'ilova/'} target="_blank" rel="noopener" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white"><Smartphone size={16} />Ilovani ochish</a>
        <div className="mt-2 rounded-lg bg-white/5 p-3">
          <div className="truncate text-sm font-semibold text-white">{admin?.full_name || admin?.email}</div>
          <div className="text-xs text-white/50">{admin ? ROLE_LABEL[admin.role] : ''}</div>
          <button onClick={signOut} className="mt-2 flex items-center gap-2 text-xs text-white/60 hover:text-white"><LogOut size={14} />Chiqish</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-granite-950 lg:block">{Side}</aside>
      {drawer && (
        <div className="fixed inset-0 z-[80] lg:hidden" onClick={() => setDrawer(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <aside className="absolute inset-y-0 left-0 w-72 bg-granite-950 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button className="absolute right-3 top-4 text-white/60" onClick={() => setDrawer(false)} aria-label="Yopish"><X size={20} /></button>
            {Side}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:h-16 sm:px-6">
          <button className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 lg:hidden" onClick={() => setDrawer(true)} aria-label="Menyu"><Menu size={18} /></button>
          <div className="flex-1 truncate text-sm font-semibold text-slate-700">{current?.label}</div>
          {can('orders') && (
            <div className="relative">
              <button onClick={() => setBellOpen((v) => !v)} className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Bildirishnomalar">
                <Bell size={18} />
                {newCount > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{newCount}</span>}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-11 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold">Yangi buyurtmalar: {newCount}</div>
                  <div className="max-h-80 overflow-y-auto">
                    {notices.length ? notices.map((n) => (
                      <Link key={n.id} to={`/admin/orders?open=${n.id}`} className="block border-b border-slate-50 px-4 py-3 text-sm hover:bg-slate-50">
                        <b>№{n.no}</b> — {n.name}<div className="text-xs text-slate-400">{dateTime(n.at)}</div>
                      </Link>
                    )) : <div className="px-4 py-6 text-center text-xs text-slate-400">Shu sessiyada yangi bildirishnoma yo'q</div>}
                  </div>
                  <Link to="/admin/orders?status=new" className="block bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100">Barcha yangi buyurtmalar →</Link>
                </div>
              )}
            </div>
          )}
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
