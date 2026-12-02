// Rasmni brauzerda kesish va kichraytirish (yuklashdan oldin).

export interface CropOptions {
  aspect: number | null;   // masalan 16/9; null = asl nisbat
  zoom: number;            // 1..3
  offsetX: number;         // -1..1 (markazdan siljish)
  offsetY: number;         // -1..1
  maxSide: number;         // natijaning eng katta tomoni (px)
  quality?: number;        // 0..1
}

export function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Rasmni o'qib bo'lmadi")); };
    img.src = url;
  });
}

/** Kesish oynasi hisoblari (canvas va ko'rinish uchun bir xil). */
export function cropRect(w: number, h: number, o: Pick<CropOptions, 'aspect' | 'zoom' | 'offsetX' | 'offsetY'>) {
  const aspect = o.aspect || w / h;
  let cw = w, ch = w / aspect;
  if (ch > h) { ch = h; cw = h * aspect; }
  cw /= o.zoom; ch /= o.zoom;
  const maxX = (w - cw) / 2, maxY = (h - ch) / 2;
  const x = maxX + o.offsetX * maxX;
  const y = maxY + o.offsetY * maxY;
  return { x, y, w: cw, h: ch };
}

export async function cropToBlob(img: HTMLImageElement, o: CropOptions): Promise<{ blob: Blob; width: number; height: number }> {
  const r = cropRect(img.naturalWidth, img.naturalHeight, o);
  const scale = Math.min(1, o.maxSide / Math.max(r.w, r.h));
  const W = Math.max(1, Math.round(r.w * scale)), H = Math.max(1, Math.round(r.h * scale));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, W, H);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/webp', o.quality ?? 0.86));
  if (blob) return { blob, width: W, height: H };
  const jpg = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', o.quality ?? 0.86));
  if (!jpg) throw new Error("Rasmni saqlab bo'lmadi");
  return { blob: jpg, width: W, height: H };
}

/** Mijoz rasmlari uchun: faqat kichraytirish. */
export async function shrinkForUpload(file: File, maxSide = 2000): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const img = await loadImage(file);
    if (Math.max(img.naturalWidth, img.naturalHeight) <= maxSide && file.size < 2_500_000) return file;
    const { blob } = await cropToBlob(img, { aspect: null, zoom: 1, offsetX: 0, offsetY: 0, maxSide, quality: 0.85 });
    return blob;
  } catch {
    return file;
  }
}

export function safeFileName(name: string, ext?: string): string {
  const base = name.replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
  const e = ext || (name.match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || 'bin');
  return `${base}.${e.toLowerCase()}`;
}
