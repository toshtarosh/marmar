import { Link } from 'react-router-dom';
import { ArrowUpRight, Calculator, PackageSearch, PenLine, Ruler } from 'lucide-react';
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
  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
      <div className="mb-6 max-w-2xl md:mb-8">
        <div className="gold-line mb-4" />
        <h2 className="section-title">{t('feat.title')}</h2>
        <p className="n-muted mt-3 text-base md:text-lg">{t('feat.sub')}</p>
      </div>
      <div className={`grid grid-cols-1 gap-3 sm:gap-4 ${items.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'}`}>
        {items.map((it) => (
          <Link key={it.k} to={it.to} className={`n-card n-press group relative flex flex-col overflow-hidden p-5 sm:p-6 ${it.hero ? 'g-hero-card' : ''}`}>
            <span className="g-ico"><it.icon size={24} /></span>
            <span className="mt-4 text-[19px] font-bold leading-snug">{t(`feat.${it.k}.t`)}</span>
            <span className="n-muted mt-1.5 text-[14.5px] leading-relaxed">{t(`feat.${it.k}.d`)}</span>
            <span className="n-acc mt-4 inline-flex items-center gap-1 text-[14px] font-bold">{t('feat.open')}<ArrowUpRight size={16} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
