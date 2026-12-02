import { ORDER_BUCKET, supabase } from './supabase';
import { safeFileName, shrinkForUpload } from './image';
import { trackingIds } from './tracking';
import type { Lang, Product } from './types';

export function newClientToken(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Arizani yuboradi: rasmlarni yopiq bucketga yuklaydi, so'ng site_submit_order() ni chaqiradi. */
export async function submitOrder(o: {
  token: string; name: string; phone: string; comment: string; files: File[];
  product?: Product | null; lang: Lang;
}): Promise<{ no: number; duplicate: boolean }> {
  const paths: string[] = [];
  for (let i = 0; i < o.files.length; i++) {
    const f = o.files[i];
    const blob = f.type === 'application/pdf' ? f : await shrinkForUpload(f);
    const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/jpeg' ? 'jpg' : undefined;
    const path = `incoming/${o.token}/${i + 1}-${safeFileName(f.name, ext)}`;
    const { error } = await supabase.storage.from(ORDER_BUCKET).upload(path, blob, { contentType: blob.type || f.type, upsert: false });
    if (error && !/exists|Duplicate/i.test(error.message)) throw error;
    paths.push(path);
  }
  const ids = trackingIds();
  const { data, error } = await supabase.rpc('site_submit_order', {
    p: {
      client_token: o.token, name: o.name.trim(), phone: o.phone.trim(),
      product_id: o.product?.id || null, product_name: o.product ? o.product.name_uz : '',
      comment: o.comment.trim(), attachments: paths, lang: o.lang,
      visitor_id: ids.visitor_id, session_id: ids.session_id,
    },
  });
  if (error) throw error;
  return data as { no: number; duplicate: boolean };
}
