// Konstruktor va kalkulyatordan buyurtma formasiga ma'lumot o'tkazish (sessiya davomida saqlanadi).
import type { DesignData, SillData } from '../lib/types';

export interface CalcLine { name: string; qty: number; price: number | null }
export interface OrderDraft {
  design?: DesignData;
  designImg?: string;   // konstruktor ko'rinishi (JPEG data URL)
  photoImg?: string;    // portret (JPEG data URL)
  calc?: { lines: CalcLine[]; total: number; productId?: string };
  sill?: SillData;      // padakolnik o'lchamlari
  t: number;
}

const KEY = 'marmar_order_draft';

export function saveDraft(d: Omit<OrderDraft, 't'>) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...readDraft(), ...d, t: Date.now() })); }
  catch {
    // joy yetmasa — rasmsiz saqlaymiz
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...d, designImg: undefined, photoImg: undefined, t: Date.now() })); } catch { /* */ }
  }
}

export function readDraft(): OrderDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as OrderDraft;
    if (!d || Date.now() - (d.t || 0) > 6 * 3600e3) return null;
    return d;
  } catch { return null; }
}

export function patchDraft(p: Partial<OrderDraft>) {
  const cur = readDraft();
  if (!cur) return;
  const next = { ...cur, ...p };
  for (const k of Object.keys(p) as (keyof OrderDraft)[]) if (p[k] === undefined) delete next[k];
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* */ }
}

export function clearDraft() {
  try { sessionStorage.removeItem(KEY); } catch { /* */ }
}

export function dataUrlToBlob(url: string): Blob {
  const [head, b64] = url.split(',');
  const type = head.match(/data:([^;]+)/)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type });
}

/** Oxirgi buyurtma (kuzatish sahifasi uchun) */
export function saveLastOrder(no: number, phone: string) {
  try { localStorage.setItem('marmar_last_order', JSON.stringify({ no, phone })); } catch { /* */ }
}
export function readLastOrder(): { no: number; phone: string } | null {
  try { const v = JSON.parse(localStorage.getItem('marmar_last_order') || 'null'); return v && v.no ? v : null; } catch { return null; }
}
