import { trackEvent } from './analytics';
import { ORDER_BUCKET, supabase } from './supabase';
import { safeFileName, shrinkForUpload } from './image';
import { trackingIds } from './tracking';
import type { DesignData, Lang, Product, SillData } from './types';

export function newClientToken(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Arizani yuboradi: rasmlarni yopiq bucketga yuklaydi, so'ng site_submit_order() ni chaqiradi.
 * extra — konstruktor ko'rinishi va portret (oldin yuklanadi), files — mijoz tanlagan fayllar.
 */
export async function submitOrder(o: {
  token: string; name: string; phone: string; comment: string; files: File[];
  product?: Product | null; lang: Lang; design?: DesignData | null; extra?: { name: string; blob: Blob }[];
  sill?: SillData | null; branch?: string;
}): Promise<{ no: number; duplicate: boolean }> {
  const paths: string[] = [];
  const all: { name: string; blob: Blob; raw: boolean }[] = [
    ...(o.extra || []).map((x) => ({ name: x.name, blob: x.blob, raw: true })),
    ...o.files.map((f) => ({ name: f.name, blob: f as Blob, raw: false })),
  ].slice(0, 6);
  for (let i = 0; i < all.length; i++) {
    const it = all[i];
    const blob = it.raw || it.blob.type === 'application/pdf' ? it.blob : await shrinkForUpload(it.blob as File);
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/jpeg' ? 'jpg' : blob.type === 'image/png' ? 'png' : undefined;
    const path = `incoming/${o.token}/${i + 1}-${safeFileName(it.name, ext)}`;
    const { error } = await supabase.storage.from(ORDER_BUCKET).upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false });
    if (error && !/exists|Duplicate/i.test(error.message)) throw error;
    paths.push(path);
  }
  const ids = trackingIds();
  const { data, error } = await supabase.rpc('site_submit_order', {
    p: {
      client_token: o.token, name: o.name.trim(), phone: o.phone.trim(),
      product_id: o.product?.id || null, product_name: o.product ? o.product.name_uz : o.sill ? 'Padakolnik' : '',
      comment: o.comment.trim(), attachments: paths, lang: o.lang,
      visitor_id: ids.visitor_id, session_id: ids.session_id,
      design: o.sill ? null : o.design || null,
      sill: o.sill || null,
      branch: o.branch || null,
    },
  });
  if (error) throw error;
  const res = data as { no?: number; duplicate?: boolean } | null;
  if (!res?.duplicate) trackEvent('generate_lead', { event_id: res?.no ? `order-${res.no}` : undefined, form: o.sill ? 'padakolnik' : 'buyurtma' }, String(res?.no ?? ''));
  return data as { no: number; duplicate: boolean };
}
