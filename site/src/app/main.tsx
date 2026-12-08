import { StrictMode, Suspense, lazy, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteProvider } from '../lib/site';
import AppShell from './AppShell';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import Works from './pages/Works';
import Order from './pages/Order';
import '../index.css';
import { detectLite } from '../lib/perf';

detectLite();

const feat = () => import('./pages/Features');
const AppConstructor = lazy(() => feat().then((m) => ({ default: m.AppConstructor })));
const AppCalculator = lazy(() => feat().then((m) => ({ default: m.AppCalculator })));
const AppTrack = lazy(() => feat().then((m) => ({ default: m.AppTrack })));
const AppSill = lazy(() => feat().then((m) => ({ default: m.AppSill })));
const AppNews = lazy(() => feat().then((m) => ({ default: m.AppNews })));
const AppNewsItem = lazy(() => feat().then((m) => ({ default: m.AppNewsItem })));
const AppReviews = lazy(() => feat().then((m) => ({ default: m.AppReviews })));
const L = (el: ReactElement) => (
  <Suspense fallback={<div className="px-4 pt-4"><div className="n-skel h-9 w-2/3" /><div className="n-skel mt-4 h-[60vh]" /></div>}>{el}</Suspense>
);

const basename = ((import.meta.env.BASE_URL || '/') + 'ilova').replace(/\/+/g, '/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={basename}>
      <SiteProvider scope="app">
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<Home />} />
            <Route path="katalog" element={<Catalog />} />
            <Route path="mahsulot/:id" element={<Product />} />
            <Route path="ishlar" element={<Works />} />
            <Route path="tarix" element={<Navigate to="/ariza" replace />} />
            <Route path="ariza" element={<Order />} />
            <Route path="konstruktor" element={L(<AppConstructor />)} />
            <Route path="kalkulyator" element={L(<AppCalculator />)} />
            <Route path="padakolnik" element={L(<AppSill />)} />
            <Route path="kuzatish" element={L(<AppTrack />)} />
            <Route path="yangiliklar" element={L(<AppNews />)} />
            <Route path="yangiliklar/:id" element={L(<AppNewsItem />)} />
            <Route path="sharhlar" element={L(<AppReviews />)} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>,
);

// Offline ishlash va tez ochilish uchun service worker
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(basename + '/sw.js', { scope: basename + '/' }).catch(() => {});
  });
}
