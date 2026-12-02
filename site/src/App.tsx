import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { SiteProvider } from './lib/site';
import PublicLayout from './public/PublicLayout';
import HomePage from './public/HomePage';
import CatalogPage from './public/CatalogPage';
import ProductPage from './public/ProductPage';
import OrderPage from './public/OrderPage';
import AccountPage from './public/AccountPage';
import PrivacyPage from './public/PrivacyPage';
import NotFound from './public/NotFound';

// Admin panel alohida yuklanadi — mijozlar uchun sayt tezroq ochiladi
const AdminApp = lazy(() => import('./admin/AdminApp'));

function Loading() {
  return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Yuklanmoqda…</div>;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <Suspense fallback={<Loading />}>
            <AdminApp />
          </Suspense>
        }
      />
      <Route element={<SiteProvider><PublicLayout /></SiteProvider>}>
        <Route index element={<HomePage />} />
        <Route path="katalog" element={<CatalogPage />} />
        <Route path="katalog/:slug" element={<CatalogPage />} />
        <Route path="mahsulot/:id" element={<ProductPage />} />
        <Route path="buyurtma" element={<OrderPage />} />
        <Route path="kabinet" element={<AccountPage />} />
        <Route path="maxfiylik" element={<PrivacyPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
