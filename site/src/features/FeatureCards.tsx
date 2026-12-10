import { Link } from 'react-router-dom';
import { ArrowUpRight, Calculator, ChevronRight, PackageSearch, PenLine, Ruler } from 'lucide-react';
import { useSite } from '../lib/site';

/** Bosh sahifa: konstruktor, kalkulyator va kuzatishga tezkor kirish */
export default function FeatureCards() {
  const { t, settings } = useSite();
  const items = [
    { to: '/konstruktor', icon: PenLine, k: 'con', hero: true },
    settings.calc.enabled && { to: '/kalkulyator', icon: Calculator, k: 'calc' },
    settings.sill.enabled && { to: '/padakolnik', icon: Ruler, k: 'sill' },
    { to: '/kuzatish', icon: PackageSearch, k: 'track' },
  ].filter(Boolean) as { to: string; icon: typeof PenLine; k: string; hero?: boolean }[];
  const [hero, ...rest] = items;
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
      <div className="mb-5 max-w-2xl md:mb-8">
        <div className="gold-line mb-4" />
        <h2 className="section-title">{t('feat.title')}</h2>
        <p className="n-muted mt-3 text-base md:text-lg">{t('feat.sub')}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        {/* asosiy karta: konstruktor */}
        <Link to={hero.to} className="nq-feat n-press group flex items-center gap-4 rounded-[22px] p-5 sm:p-6">
          <span className="nq-feat-ico grid h-12 w-12 shrink-0 place-items-center rounded-[14px]"><hero.icon size={24} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] font-bold leading-snug">{t(`feat.${hero.k}.t`)}</span>
            <span className="nq-feat-sub mt-0.5 block text-[13.5px] leading-snug">{t(`feat.${hero.k}.d`)}</span>
          </span>
          <ArrowUpRight size={20} className="shrink-0 opacity-80 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
        {/* qolganlari: ro'yxat */}
        {rest.length > 0 && (
          <div className="n-card overflow-hidden !p-0">
            {rest.map((it, i) => (
              <Link key={it.k} to={it.to} className={`n-press flex min-h-[56px] items-center gap-3 px-4 py-3.5 sm:px-5 ${i ? 'border-t border-[color:var(--line)]' : ''}`}>
                <it.icon size={22} className="nq-row-ico shrink-0" />
                <span className="min-w-0 flex-1 text-[15px] font-bold">{t(`feat.${it.k}.t`)}</span>
                <ChevronRight size={18} className="n-acc shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
