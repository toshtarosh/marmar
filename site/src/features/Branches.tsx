import { Clock, MapPin, Navigation, Phone } from 'lucide-react';
import { useSite } from '../lib/site';
import { cls, phoneHref } from '../lib/format';
import type { Branch } from '../lib/types';
import { googleOpen, hasCoords, mapHref, yandexEmbed, yandexRoute } from './branchMap';

/** Filiallar: manzil, telefon, ish vaqti, xarita. compact — ilova uchun (xarita oynasisiz, faqat tugmalar) */
export default function Branches({ compact, map = true, single, className }: { compact?: boolean; map?: boolean; single?: boolean; className?: string }) {
  const { settings, lang, t } = useSite();
  const list = settings.branches.filter((b) => b.name_uz || b.address_uz);
  if (!list.length) return null;
  const L = (b: Branch, k: 'name' | 'address' | 'hours') => (lang === 'ru' ? b[`${k}_ru`] || b[`${k}_uz`] : b[`${k}_uz`]);
  return (
    <div className={cls('grid grid-cols-1 gap-3', !compact && !single && list.length > 1 && 'md:grid-cols-2', className)}>
      {list.map((b) => {
        const href = mapHref(b, lang);
        const phone = b.phone || settings.phones[0] || '';
        const hours = L(b, 'hours') || (lang === 'ru' ? settings.hours_ru : settings.hours_uz);
        return (
          <div key={b.id} className="n-card overflow-hidden">
            {map && !compact && hasCoords(b) && (
              <iframe title={L(b, 'name')} src={yandexEmbed(b)} loading="lazy" className="block h-48 w-full border-0" referrerPolicy="no-referrer-when-downgrade" />
            )}
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 text-[17px] font-extrabold"><MapPin size={18} className="n-acc shrink-0" />{L(b, 'name')}</div>
              {L(b, 'address') && <div className="n-muted mt-1 text-[14.5px] leading-snug">{L(b, 'address')}</div>}
              <div className="mt-2 space-y-1 text-[14px]">
                {phone && <a href={phoneHref(phone)} className="flex items-center gap-2 font-bold hover:text-[color:var(--acc)]"><Phone size={15} className="n-acc" />{phone}</a>}
                {hours && <div className="flex items-start gap-2 text-[color:var(--ink2)]"><Clock size={15} className="n-acc mt-0.5 shrink-0" /><span className="whitespace-pre-line">{hours}</span></div>}
              </div>
              {(href || hasCoords(b)) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {href && <a href={href} target="_blank" rel="noopener noreferrer" className="n-btn-soft !min-h-[42px] !px-4 text-[14px]"><MapPin size={15} />{t('branch.map')}</a>}
                  {hasCoords(b) && <a href={yandexRoute(b)} target="_blank" rel="noopener noreferrer" className="n-btn-ghost !min-h-[42px] !px-4 text-[14px]"><Navigation size={15} />{t('branch.route')}</a>}
                  {hasCoords(b) && !b.map_link && <a href={googleOpen(b)} target="_blank" rel="noopener noreferrer" className="n-btn-ghost !min-h-[42px] !px-4 text-[14px]">Google</a>}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Ariza formasi: qaysi filialga */
export function BranchPicker({ value, onChange, labelClass }: { value: string; onChange: (v: string) => void; labelClass?: string }) {
  const { settings, lang, t } = useSite();
  const list = settings.branches.filter((b) => b.name_uz);
  if (list.length < 2) return null;
  const opts = [...list.map((b) => ({ id: b.id, label: (lang === 'ru' ? b.name_ru || b.name_uz : b.name_uz) })), { id: '', label: t('branch.any') }];
  return (
    <div>
      <div className={labelClass || 'n-label'}>{t('branch.pick')}</div>
      <div className="flex flex-wrap gap-2">
        {opts.map((o) => (
          <button key={o.id || 'any'} type="button" onClick={() => onChange(o.id)} aria-pressed={value === o.id}
            className={cls('rounded-full border px-4 py-2 text-[14px] font-semibold transition',
              value === o.id ? 'border-transparent bg-white shadow-[inset_0_0_0_2px_var(--acc)] text-[color:var(--ink)]' : 'border-white/80 bg-white/55 text-[color:var(--ink2)]')}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
