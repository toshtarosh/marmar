import { Quote } from 'lucide-react';
import { useSite } from '../../lib/site';
import type { TimelineItem } from '../../lib/types';
import { Counter, Reveal } from '../ui';
import { useSince } from '../AppShell';
import { kindMeta } from './Home';

export default function Story() {
  const { sections, block, t, lang } = useSite();
  const { since, years } = useSince();
  const tl = sections.find((s) => s.key === 'app_timeline');
  const story = sections.find((s) => s.key === 'app_story');
  const items = ((tl?.content.items || []) as TimelineItem[]).slice().sort((a, b) => Number(a.year) - Number(b.year));
  const sb = block(story);

  return (
    <div className="pt-6">
      {/* sarlavha: katta yillar raqami */}
      <div className="px-5 text-center">
        <div className="ap-eyebrow">{since} — {new Date().getFullYear()}</div>
        <div className="gold-text gold-shine mt-3 font-display text-[110px] font-bold leading-[0.9]"><Counter value={String(years)} /></div>
        <div className="mt-1 text-[12px] font-bold uppercase tracking-[0.35em] text-jade-700">{t('app.splash.years')}</div>
        <h1 className="mt-5 font-display text-[32px] font-semibold leading-tight text-ink-900">{block(tl).title}</h1>
        {block(tl).subtitle && <p className="mt-1.5 text-[14px] text-ink-500">{block(tl).subtitle}</p>}
      </div>

      {(sb.body || sb.quote) && (
        <Reveal className="mx-4 mt-8">
          <div className="ap-card marble-card p-6">
            {sb.title && <h2 className="font-display text-[26px] font-semibold text-ink-900">{sb.title}</h2>}
            {sb.body && <p className="mt-2 whitespace-pre-line text-[15px] leading-[1.75] text-ink-600">{sb.body}</p>}
            {sb.quote && (
              <figure className="mt-5 border-l-2 border-gold-400 pl-4">
                <Quote size={18} className="text-gold-500" />
                <blockquote className="mt-1 font-display text-[20px] italic leading-snug text-ink-800">{sb.quote}</blockquote>
                {sb.quote_author && <figcaption className="mt-2 text-[12px] font-bold uppercase tracking-[0.16em] text-jade-700">— {sb.quote_author}</figcaption>}
              </figure>
            )}
          </div>
        </Reveal>
      )}

      {/* vaqt chizig'i */}
      <div className="relative mx-5 mt-10 pb-6">
        <div className="absolute bottom-0 left-[19px] top-0 w-[2px] origin-top animate-grow-y rounded bg-gradient-to-b from-gold-300 via-jade-500 to-gold-500" />
        {items.map((it, i) => {
          const k = kindMeta(it.kind);
          const tx = (lang === 'ru' ? it.ru : it.uz) || it.uz || { t: '', d: '' };
          return (
            <Reveal key={i} delay={60} className="relative mb-6 pl-14">
              <span className={`absolute left-0 top-3 grid h-10 w-10 place-items-center rounded-full ${k.dot} text-white shadow-soft ring-4 ring-marble-50`}><k.icon size={17} /></span>
              <div className="ap-card overflow-hidden bg-white">
                {it.image && <img src={it.image} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />}
                <div className="p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="gold-text font-display text-[34px] font-bold leading-none">{it.year}</div>
                    <span className="rounded-full bg-marble-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500">{t(k.key)}</span>
                  </div>
                  <div className="mt-2 font-display text-[20px] font-semibold leading-snug text-ink-900">{tx.t}</div>
                  {tx.d && <p className="mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-ink-600">{tx.d}</p>}
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
