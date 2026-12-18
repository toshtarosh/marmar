import { useState, type ImgHTMLAttributes } from 'react';
import { imgVariants, type ImgMap } from '../seo/meta.js';

declare global {
  interface Window { __IMG?: ImgMap }
}

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes'> & {
  src: string;
  /** ekranda egallaydigan kenglik (IMG_SIZES.card / IMG_SIZES.main) */
  sizes: string;
  /** birinchi ekrandagi asosiy rasm (LCP): oldinroq yuklanadi */
  priority?: boolean;
};

/**
 * Mahsulot rasmi: CI yasagan kichik WebP nusxalar bo'lsa — srcset bilan (telefon kichigini oladi),
 * bo'lmasa yoki nusxa ochilmasa — asl rasm. Ro'yxat sahifaga window.__IMG sifatida yoziladi (scripts/prerender.mjs).
 */
export function Img({ src, sizes, priority, loading, ...rest }: Props) {
  const [broken, setBroken] = useState(false);
  const v = broken ? null : imgVariants(src, typeof window !== 'undefined' ? window.__IMG : null);
  // React 18 fetchPriority'ni tanimaydi — kichik harf bilan to'g'ridan-to'g'ri atribut
  const pr = priority ? { fetchpriority: 'high' } : {};
  return (
    <img
      {...rest}
      {...pr}
      src={src}
      srcSet={v?.srcset}
      sizes={v ? sizes : undefined}
      width={v?.w ?? rest.width}
      height={v?.h ?? rest.height}
      loading={priority ? 'eager' : loading}
      decoding={priority ? 'sync' : 'async'}
      onError={(e) => { if (v) setBroken(true); rest.onError?.(e); }}
    />
  );
}
