import { useEffect, type ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { supabaseConfigured } from '../lib/supabase';
import type { Perm } from '../lib/types';
import { AdminAuthProvider, useAdmin } from './auth';
import { Loading, ToastProvider } from './ui';
import AdminLayout from './AdminLayout';
import LoginPage from './LoginPage';
import Dashboard from './Dashboard';
import Visitors from './Visitors';
import Orders from './Orders';
import Products from './Products';
import PortfolioAdmin from './Portfolio';
import Content from './Content';
import MediaPage from './MediaPage';
import NewsAdmin from './News';
import PagesAdmin from './PagesAdmin';
import ReviewsAdmin from './Reviews';
import SettingsPage from './SettingsPage';
import Users from './Users';
import Audit from './Audit';

function Guard({ perm, children }: { perm: Perm; children: ReactElement }) {
  const { can } = useAdmin();
  if (!can(perm)) return <div className="a-card text-sm text-slate-500">Bu bo'lim uchun ruxsatingiz yo'q.</div>;
  return children;
}

function Home() {
  const { can } = useAdmin();
  if (can('analytics')) return <Dashboard />;
  if (can('orders')) return <Navigate to="/admin/orders" replace />;
  if (can('content')) return <Navigate to="/admin/content" replace />;
  return <div className="a-card text-sm text-slate-500">Ruxsat berilgan bo'lim yo'q.</div>;
}

function Gate() {
  const { loading, session, admin } = useAdmin();
  if (loading) return <Loading />;
  if (!session || !admin) return <LoginPage />;
  return (
    <AdminLayout>
      <Routes>
        <Route index element={<Home />} />
        <Route path="visitors" element={<Guard perm="analytics"><Visitors /></Guard>} />
        <Route path="orders" element={<Guard perm="orders"><Orders /></Guard>} />
        <Route path="products" element={<Guard perm="products"><Products /></Guard>} />
        <Route path="portfolio" element={<Guard perm="products"><PortfolioAdmin /></Guard>} />
        <Route path="content" element={<Guard perm="content"><Content /></Guard>} />
        <Route path="media" element={<Guard perm="content"><MediaPage /></Guard>} />
        <Route path="news" element={<Guard perm="content"><NewsAdmin /></Guard>} />
        <Route path="pages" element={<Guard perm="content"><PagesAdmin /></Guard>} />
        <Route path="reviews" element={<Guard perm="content"><ReviewsAdmin /></Guard>} />
        <Route path="settings" element={<Guard perm="settings"><SettingsPage /></Guard>} />
        <Route path="users" element={<Guard perm="users"><Users /></Guard>} />
        <Route path="audit" element={<Guard perm="audit"><Audit /></Guard>} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminLayout>
  );
}

export default function AdminApp() {
  useEffect(() => {
    document.title = 'MARMAR — Admin';
    // admin sarlavhalari (font-display) Cormorant bilan: ommaviy sayt bu shriftni yuklamaydi (index.html)
    if (!document.getElementById('admin-font')) {
      const l = document.createElement('link');
      l.id = 'admin-font'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&display=swap';
      document.head.appendChild(l);
    }
    const m = document.querySelector('meta[name="theme-color"]');
    m?.setAttribute('content', '#ffffff');
    return () => m?.setAttribute('content', '#0b0b0c');
  }, []);
  if (!supabaseConfigured) {
    return <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center text-sm text-slate-600">VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY sozlanmagan.</div>;
  }
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <ToastProvider>
        <AdminAuthProvider>
          <Gate />
        </AdminAuthProvider>
      </ToastProvider>
    </div>
  );
}
