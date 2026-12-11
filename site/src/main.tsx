import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { detectLite } from './lib/perf';
import { isRuPath, langRedirect } from './lib/langUrl';

detectLite();

// Ruscha sahifalar /ru/... manzilida: router shu prefiks bilan ishlaydi, ichki havolalar ham /ru/ bilan chiqadi
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
const basename = BASE + (isRuPath(location.pathname.slice(BASE.length)) ? '/ru' : '');

if (!langRedirect()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={basename || undefined}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
}
