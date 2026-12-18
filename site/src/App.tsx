import { Suspense, lazy, type ReactElement } from 'react';
import { Route, Routes } from 'react-router-dom';
import { SiteProvider } from './lib/site';
import PublicLayout from './public/PublicLayout';
import HomePage from './public/HomePage';
import CatalogPage from './public/CatalogPage';
import ProductPage from './public/ProductPage';
import OrderPage from './public/OrderPage';
import AccountPage from './public/AccountPage';
import PrivacyPage from './public/PrivacyPage';
import { ArticlePage, ArticlesPage, INFO_SLUGS, InfoPage, REGION_SLUGS } from './public/InfoPages';
import { AboutPage, ContactPage, PortfolioPage } from './public/CompanyPages';
import NotFound from './public/NotFound';

// Admin panel va yangi sahifalar alohida yuklanadi — mijozlar uchun sayt tezroq ochiladi
const AdminApp = lazy(() => import('./admin/AdminApp'));
const fp = () => import('./public/FeaturePages');
const ConstructorPage = lazy(() => fp().then((m) => ({ default: m.ConstructorPage })));
const CalculatorPage = lazy(() => fp().then((m) => ({ default: m.CalculatorPage })));
const TrackPage = lazy(() => fp().then((m) => ({ default: m.TrackPage })));
const SillPage = lazy(() => fp().then((m) => ({ default: m.SillPage })));
const NewsPage = lazy(() => fp().then((m) => ({ default: m.NewsPage })));
const NewsItemPage = lazy(() => fp().then((m) => ({ default: m.NewsItemPage })));
const ReviewsPage = lazy(() => fp().then((m) => ({ default: m.ReviewsPage })));

function PageLoading() {
  return <div className="mx-auto max-w-6xl px-4 py-16"><div className="n-skel h-10 w-2/3 max-w-md" /><div className="n-skel mt-4 h-5 w-1/2 max-w-sm" /><div className="n-skel mt-8 h-72" /></div>;
}
const L = (el: ReactElement) => <Suspense fallback={<PageLoading />}>{el}</Suspense>;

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
        {[...INFO_SLUGS, ...REGION_SLUGS].map((s) => <Route key={s} path={s} element={<InfoPage slug={s} />} />)}
        <Route path="portfolio" element={<PortfolioPage />} />
        <Route path="biz-haqimizda" element={<AboutPage />} />
        <Route path="aloqa" element={<ContactPage />} />
        <Route path="maqolalar" element={<ArticlesPage />} />
        <Route path="maqolalar/:slug" element={<ArticlePage />} />
        <Route path="konstruktor" element={L(<ConstructorPage />)} />
        <Route path="kalkulyator" element={L(<CalculatorPage />)} />
        <Route path="padakolnik" element={L(<SillPage />)} />
        <Route path="kuzatish" element={L(<TrackPage />)} />
        <Route path="yangiliklar" element={L(<NewsPage />)} />
        <Route path="yangiliklar/:id" element={L(<NewsItemPage />)} />
        <Route path="sharhlar" element={L(<ReviewsPage />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
