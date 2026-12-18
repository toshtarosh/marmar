// O'zbekcha kirill sahifalari (/uz-cyrl/...): React lotin matnni chizadi, shu kuzatuvchi esa sahifadagi
// matn va atributlarni (placeholder, title, alt, aria-label) darhol kirillga o'giradi — brauzer chizishidan oldin
// (MutationObserver mikro-vazifada ishlaydi), shuning uchun lotin matn ekranda ko'rinmaydi.
// Foydalanuvchi yozadigan maydonlar (input, textarea) va data-latn / translate="no" belgili joylarga tegilmaydi.
// Kirill varianti yo'q sahifalarga havolalar lotin manzilga almashtiriladi va to'liq yuklanadi.
import { cyr, isCyrPath, isCyrRoute, stripCyr } from '../seo/cyr.js';

const ATTRS = ['placeholder', 'title', 'alt', 'aria-label'];
// umuman tegilmaydi
const SKIP = 'script,style,[data-latn],[translate="no"]';
// ichidagi matnga tegilmaydi (foydalanuvchi yozgan matn, kod), lekin o'z atributlari (placeholder) o'giriladi
const KEEP_TEXT = 'textarea,code,pre,[contenteditable="true"]';
const LATIN = /[A-Za-z]/;

const skipped = (el: Element | null) => !el || !!el.closest(SKIP);
const textSkipped = (el: Element | null) => skipped(el) || !!el!.closest(KEEP_TEXT);

function fixText(n: Text) {
  const v = n.nodeValue || '';
  if (!LATIN.test(v) || textSkipped(n.parentElement)) return;
  const c = cyr(v);
  if (c !== v) n.nodeValue = c;
}

/** /uz-cyrl/aloqa (kirill varianti yo'q) -> /aloqa */
function fixHref(a: Element) {
  const h = a.getAttribute('href');
  if (!h || !isCyrPath(h)) return;
  const i = h.search(/[?#]/);
  const p = stripCyr(i < 0 ? h : h.slice(0, i));
  if (!isCyrRoute(p)) a.setAttribute('href', p + (i < 0 ? '' : h.slice(i)));
}

function fixEl(el: Element) {
  if (skipped(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v && LATIN.test(v)) { const c = cyr(v); if (c !== v) el.setAttribute(a, c); }
  }
  if (el.tagName === 'A') fixHref(el);
}

function walk(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) { fixText(root as Text); return; }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  const el = root as Element;
  if (skipped(el)) return;
  fixEl(el);
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      if (n.nodeType !== Node.ELEMENT_NODE) return NodeFilter.FILTER_ACCEPT;
      const e = n as Element;
      if (e.matches(SKIP)) return NodeFilter.FILTER_REJECT;
      if (e.matches(KEEP_TEXT)) { fixEl(e); return NodeFilter.FILTER_REJECT; }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) fixText(n as Text); else fixEl(n as Element);
  }
}

let started = false;
export function startCyrDom() {
  if (started || typeof MutationObserver === 'undefined') return;
  started = true;
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target as Text);
      else if (m.type === 'attributes') fixEl(m.target as Element);
      else m.addedNodes.forEach(walk);
    }
  });
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS, 'href'] });
  walk(document.body);
  // Lotin sahifaga havola: React Router emas, brauzer o'zi to'liq ochadi (u sahifa lotin yozuvida ishlaydi).
  // Hujjat darajasida, ushlash bosqichida — React'ning onClick'idan oldin.
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    let u: URL;
    try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin) return;
    if (isCyrPath(u.pathname) && isCyrRoute(stripCyr(u.pathname))) return;
    e.stopPropagation();
    if (isCyrPath(u.pathname)) { e.preventDefault(); location.assign(stripCyr(u.pathname) + u.search + u.hash); }
  }, true);
}

