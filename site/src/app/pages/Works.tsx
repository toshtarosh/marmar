import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { useSite } from '../../lib/site';
import { Empty, Reveal } from '../ui';

export default function Works() {
  const { gallery, t, block, sections, lang } = useSite();
  const s = sections.find((x) => x.key === 'app_gallery');
  const b = block(s);
  const [open, setOpen] = useState<number | null>(null);
  const cur = open !== null ? gallery[open] : null;
  return (
    <div className="pt-3">
      <div className="px-5">
        <h1 className="n-title">{b.title || t('app.tab.works')}</h1>
        {b.subtitle && <p className="n-muted mt-1.5 text-[15px]">{b.subtitle}</p>}
      </div>
      {gallery.length ? (
        <div className="mt-5 columns-2 gap-2.5 px-4">
          {gallery.map((m, i) => (
            <Reveal key={m.id} delay={(i % 4) * 50} className="mb-2.5 break-inside-avoid">
              <button onClick={() => setOpen(i)} className="n-press block w-full overflow-hidden rounded-[18px]" style={{ boxShadow: 'var(--shadow)' }}>
                <img src={m.url} alt={(lang === 'ru' ? m.alt_ru : m.alt_uz) || ''} loading="lazy" className="w-full" />
              </button>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <Empty icon={<Images size={28} />} title={t('app.works_empty')} text={t('app.works_empty_d')}
            action={<Link to="/katalog" className="n-btn-soft w-full">{t('app.tab.catalog')}</Link>} />
        </div>
      )}

      {cur && open !== null && (
        <div className="fixed inset-0 z-[120] flex flex-col bg-[#0f171d]/95 backdrop-blur" onClick={() => setOpen(null)}>
          <div className="flex justify-end p-4 pt-[max(16px,env(safe-area-inset-top))]"><button className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Yopish"><X /></button></div>
          <div className="flex flex-1 items-center justify-center px-3"><img src={cur.url} alt="" className="max-h-[76vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} /></div>
          {(lang === 'ru' ? cur.alt_ru : cur.alt_uz) && <p className="px-6 pb-2 text-center text-[14px] text-white/80">{lang === 'ru' ? cur.alt_ru : cur.alt_uz}</p>}
          {gallery.length > 1 && (
            <div className="flex justify-center gap-4 p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <button onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + gallery.length) % gallery.length); }} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white" aria-label="Oldingi"><ChevronLeft /></button>
              <div className="self-center text-[13px] font-semibold text-white/60">{open + 1} / {gallery.length}</div>
              <button onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % gallery.length); }} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white" aria-label="Keyingi"><ChevronRight /></button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
