import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SiteProvider } from '../lib/site';
import AppShell from './AppShell';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import Works from './pages/Works';
import Story from './pages/Story';
import Order from './pages/Order';
import '../index.css';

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
            <Route path="tarix" element={<Story />} />
            <Route path="ariza" element={<Order />} />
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
