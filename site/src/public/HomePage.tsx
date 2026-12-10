import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSite } from '../lib/site';
import { RenderSection } from './sections';
import FeatureCards from '../features/FeatureCards';
import { NewsCard } from '../features/News';
import { ReviewsBlock } from '../features/Reviews';

function NewsSection() {
  const { news, t } = useSite();
  if (!news.length) return null;
  return (
    <section className="n-cv mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
        <div><div className="gold-line mb-4" /><h2 className="section-title">{t('news.title')}</h2></div>
        <Link to="/yangiliklar" className="btn-ghost">{t('app.see_all')}<ArrowRight size={16} /></Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{news.slice(0, 3).map((n) => <NewsCard key={n.id} n={n} />)}</div>
    </section>
  );
}

export default function HomePage() {
  const { sections, error } = useSite();
  const keys = sections.map((s) => s.key);
  // qo'shimcha bloklar: konstruktor/kalkulyator kartalari — bosh rasmdan keyin, yangiliklar — katalogdan keyin, sharhlar — aloqadan oldin
  const afterHero = keys.includes('hero') ? 'hero' : keys[0];
  // yangiliklar — "Qanday ishlaymiz"dan keyin (bo'lmasa katalogdan keyin)
  const afterProducts = keys.includes('process') ? 'process' : keys.includes('products') ? 'products' : afterHero;
  const beforeContact = keys.includes('contact') ? 'contact' : null;
  const reviews = <section className="n-cv mx-auto max-w-7xl px-4 pt-14 sm:px-6 md:pt-20"><ReviewsBlock /></section>;
  return (
    <div className="nq-home">
      {error && error !== 'NOT_CONFIGURED' && (
        <div className="bg-red-50 px-4 py-2 text-center text-xs text-red-700">Ma'lumotlarni yuklashda xatolik: {error}</div>
      )}
      {sections.map((s) => (
        <Fragment key={s.id}>
          {s.key === beforeContact && reviews}
          <RenderSection s={s} />
          {s.key === afterHero && <FeatureCards />}
          {s.key === afterProducts && <NewsSection />}
        </Fragment>
      ))}
      {!sections.length && <FeatureCards />}
      {!beforeContact && reviews}
    </div>
  );
}
