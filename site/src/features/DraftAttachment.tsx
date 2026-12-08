import { Link } from 'react-router-dom';
import { Calculator as CalcIcon, PenLine, X } from 'lucide-react';
import { useSite } from '../lib/site';
import { money } from '../lib/format';
import type { OrderDraft } from './orderDraft';

/** Buyurtma formasida: konstruktor dizayni va kalkulyator hisobi biriktirilganini ko'rsatadi */
export default function DraftAttachment({ draft, constructorPath, onRemoveDesign, onRemoveCalc }: {
  draft: OrderDraft | null; constructorPath: string; onRemoveDesign: () => void; onRemoveCalc: () => void;
}) {
  const { t, settings, lang } = useSite();
  if (!draft || (!draft.design && !draft.calc)) return null;
  const d = draft.design;
  return (
    <div className="space-y-3">
      {d && (
        <div className="n-attach">
          {draft.designImg
            ? <img src={draft.designImg} alt="" className="h-24 w-[72px] shrink-0 rounded-[12px] object-cover" />
            : <span className="grid h-24 w-[72px] shrink-0 place-items-center rounded-[12px] bg-white/60"><PenLine size={20} /></span>}
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-bold uppercase tracking-[.1em] n-acc">{t('con.attached')}</div>
            <div className="mt-1 line-clamp-2 break-words text-[16px] font-bold leading-snug" translate="no">{d.name || '—'}</div>
            <div className="n-muted text-[13px]">{[d.born, d.died].filter(Boolean).join(' – ')}</div>
            {d.text && <div className="n-muted mt-0.5 line-clamp-2 whitespace-pre-line text-[13px]" translate="no">{d.text}</div>}
            <Link to={constructorPath} className="n-acc mt-1 inline-block text-[13px] font-bold">{t('con.edit')}</Link>
          </div>
          <button type="button" onClick={onRemoveDesign} className="n-icon-btn !h-9 !w-9 shrink-0" aria-label={t('con.remove')}><X size={16} /></button>
        </div>
      )}
      {draft.calc && (
        <div className="n-attach">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] n-soft n-acc"><CalcIcon size={20} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-bold uppercase tracking-[.1em] n-acc">{t('calc.total')}</div>
            <div className="mt-0.5 text-[18px] font-extrabold">{money(draft.calc.total, settings.currency, lang)}</div>
            <div className="n-muted mt-0.5 text-[13px] leading-snug">{draft.calc.lines.map((l) => `${l.name}${l.qty > 1 ? ` ×${l.qty}` : ''}`).join(', ')}</div>
          </div>
          <button type="button" onClick={onRemoveCalc} className="n-icon-btn !h-9 !w-9 shrink-0" aria-label={t('con.remove')}><X size={16} /></button>
        </div>
      )}
    </div>
  );
}
