import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './fonts.css';
import './index.css';
import { detectLite } from './lib/perf';
import { isRuPath, langRedirect } from './lib/langUrl';
import { hasSiteCache, prefetchSite } from './lib/site';

detectLite();

// Ruscha sahifalar /ru/... manzilida: router shu prefiks bilan ishlaydi, ichki havolalar ham /ru/ bilan chiqadi
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const basename = BASE + (isRuPath(location.pathname.slice(BASE.length)) ? '/ru' : '');

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={basename || undefined}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}

if (!langRedirect()) {
  const path = location.pathname.replace(/(.)\/$/, '$1');
  const isSite = !/^\/admin(\/|$)/.test(path);
  if (isSite) prefetchSite('site');
  // Statik HTML (scripts/prerender.mjs) aynan shu manzil uchun yozilgan bo'lsa va brauzerda saqlangan nusxa bo'lmasa:
  // ma'lumot kelguncha o'sha matn ko'rinib turadi (bo'sh ekran o'rniga), keyin sayt chiziladi.
  // Ma'lumot uzoq kelmasa (sekin internet) — 6 soniyadan keyin baribir chiziladi.
  const pre = document.querySelector('#root > [data-pre]')?.getAttribute('data-pre');
  if (isSite && pre === path && !hasSiteCache('site')) {
    let done = false;
    const go = () => { if (!done) { done = true; render(); } };
    prefetchSite('site').then(go, go);
    setTimeout(go, 6000);
  } else {
    render();
  }
}
