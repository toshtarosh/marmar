import { useCallback, useState } from 'react';
import { money } from '../lib/format';
import type { Lang } from '../lib/types';
import { designSummary } from './designer';
import { clearDraft, dataUrlToBlob, patchDraft, readDraft, saveLastOrder, type OrderDraft } from './orderDraft';

/** Buyurtma formalari uchun: konstruktor/kalkulyator ma'lumotini olish, yuborishda qo'shish */
export function useDraft(lang: Lang, currency: string) {
  const [draft, setDraft] = useState<OrderDraft | null>(() => readDraft());

  const removeDesign = useCallback(() => {
    patchDraft({ design: undefined, designImg: undefined, photoImg: undefined }); setDraft(readDraft());
  }, []);
  const removeCalc = useCallback(() => { patchDraft({ calc: undefined }); setDraft(readDraft()); }, []);

  /** izohga qo'shiladigan matn (admin va ichki dastur ham ko'radi) */
  const commentPrefix = (): string => {
    const parts: string[] = [];
    if (draft?.design) parts.push(designSummary(draft.design, lang));
    if (draft?.calc) {
      parts.push([
        lang === 'ru' ? '— Калькулятор —' : '— Kalkulyator —',
        ...draft.calc.lines.map((l) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}: ${l.price ? money(l.price, currency, lang) : (lang === 'ru' ? 'по договорённости' : 'kelishiladi')}`),
        `${lang === 'ru' ? 'Итого' : 'Jami'}: ${money(draft.calc.total, currency, lang)}`,
      ].join('\n'));
    }
    return parts.join('\n\n');
  };

  const extraFiles = (): { name: string; blob: Blob }[] => {
    const out: { name: string; blob: Blob }[] = [];
    try {
      if (draft?.designImg) out.push({ name: 'konstruktor.jpg', blob: dataUrlToBlob(draft.designImg) });
      if (draft?.photoImg) out.push({ name: 'portret.jpg', blob: dataUrlToBlob(draft.photoImg) });
    } catch { /* */ }
    return out;
  };

  const done = (no: number, phone: string) => { clearDraft(); setDraft(null); saveLastOrder(no, phone); };

  return { draft, removeDesign, removeCalc, commentPrefix, extraFiles, done };
}
