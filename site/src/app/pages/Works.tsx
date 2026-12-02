import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useSite } from '../../lib/site';
import { Eyebrow, Reveal } from '../ui';

export default function Works() {
  const { gallery, t, block, sections, lang } = useSite();
  const s = sections.find((x) => x.key === 'app_gallery');
  const [open, setOpen] = useState<number | null>(null);
  const cur = open !== null ? gallery[open] : null;
  return (
    <div className="pt-6">
      <div className="px-5">
        <Eyebrow>{t('app.tab.works')}</Eyebrow>
        <h1 className="ap-title mt-2">{block(s).title || t('nav.gallery')}</h1>
        {block(s).subtitle && <p className="mt-2 text-[14px] text-ink-500">{block(s).subtitle}</p>}
      </div>
      {gallery.length ? (
        <div className="mt-5 columns-2 gap-2.5 px-4">
          {gallery.map((m, i) => (
            <Reveal key={m.id} delay={(i % 4) * 60} className="mb-2.5 break-inside-avoid">
              <button onClick={() => setOpen(i)} className="block w-full overflow-hidden rounded-[20px] shadow-soft ring-1 ring-marble-200">
                <img src={m.url} alt={(lang === 'ru' ? m.alt_ru : m.alt_uz) || ''} loading="lazy" className="w-full" />
              </button>
            </Reveal>
          ))}
        </div>
      ) : <p className="mx-5 mt-6 rounded-[24px] bg-white/70 p-8 text-center text-ink-500 ring-1 ring-marble-200">{t('gallery.empty')}</p>}

      {cur && open !== null && (
        <div className="fixed inset-0 z-[120] flex flex-col bg-ink-900/95 backdrop-blur" onClick={() => setOpen(null)}>
          <div className="pt-safe flex justify-end p-4"><button className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" aria-label="Yopish"><X /></button></div>
          <div className="flex flex-1 items-center justify-center px-3"><img src={cur.url} alt="" className="max-h-[78vh] max-w-full rounded-2xl object-contain" onClick={(e) => e.stopPropagation()} /></div>
          {(lang === 'ru' ? cur.alt_ru : cur.alt_uz) && <p className="px-6 pb-2 text-center text-[14px] text-white/80">{lang === 'ru' ? cur.alt_ru : cur.alt_uz}</p>}
          {gallery.length > 1 && (
            <div className="pb-safe flex justify-center gap-4 p-4">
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
