import { Fragment, type ReactNode } from 'react';
import { useSite } from '../lib/site';
import type { Section } from '../lib/types';
import { faqItems } from '../lib/md';
import { CustomSection } from './sections';
import {
  HomeArticles, HomeBranches, HomeCalc, HomeFaq, HomeFinal, HomeHero, HomePortfolio, HomeProducts, HomeRemote,
  HomeReviews, HomeServices, HomeSteps, HomeWhy,
} from './HomeBlocks';

/**
 * Bosh sahifa: hero va 12 bo'lim (4-bosqich).
 * Bo'limlar bazadagi tartibda (admin "Kontent"), har biri o'z guruhini chizadi:
 *   hero → hero | products → 1 katalog, 2 xizmatlar, 3 nima uchun | gallery → 4 portfolio, 5 kalkulyator |
 *   process → 6 bosqichlar, 7 masofaviy, 8 sharhlar, 9 maqolalar, 10 savollar | contact → 11 filiallar, 12 yakuniy ariza.
 * "about" matni 3-bo'limning kirish so'zi bo'ladi. Guruhi o'chirilgan bloklar ariza bo'limidan oldin chiqadi.
 * Ma'lumoti yo'q bloklar (portfolio, sharhlar, maqolalar, savollar) umuman chiqmaydi. Fon (oq/tosh) navbatma-navbat.
 */
type Item = { key: string; el: (stone: boolean) => ReactNode };

export default function HomePage() {
  const { sections, error, portfolio, gallery, reviews, pages } = useSite();
  const by = (type: string) => sections.find((s) => s.type === type);
  const about = by('about');
  const articles = pages.filter((p) => p.kind === 'article').slice(0, 3);
  const faq = pages.find((p) => p.kind === 'faq' && faqItems(p.body_uz).length > 0);

  const blocks: Record<string, Item | null> = {
    services: { key: 'services', el: (st) => <HomeServices stone={st} /> },
    why: { key: 'why', el: (st) => <HomeWhy stone={st} about={about} /> },
    calc: { key: 'calc', el: (st) => <HomeCalc stone={st} /> },
    remote: { key: 'remote', el: (st) => <HomeRemote stone={st} /> },
    reviews: reviews.count > 0 ? { key: 'reviews', el: (st) => <HomeReviews stone={st} /> } : null,
    articles: articles.length ? { key: 'articles', el: (st) => <HomeArticles stone={st} list={articles} /> } : null,
    faq: faq ? { key: 'faq', el: (st) => <HomeFaq stone={st} page={faq} /> } : null,
  };
  const used = new Set<string>();
  const take = (...keys: string[]) => keys.map((k) => { used.add(k); return blocks[k]; });

  const groups: (Item | null)[][] = [];
  let hero: Section | undefined;
  let contact: Section | undefined;
  const custom: Item[] = [];
  for (const s of sections) {
    switch (s.type) {
      case 'hero': hero = hero || s; break;
      case 'products': groups.push([{ key: s.id, el: (st) => <HomeProducts s={s} stone={st} /> }, ...take('services', 'why')]); break;
      case 'gallery': groups.push([(portfolio.length || gallery.length) ? { key: s.id, el: (st) => <HomePortfolio s={s} stone={st} /> } : null, ...take('calc')]); break;
      case 'process': groups.push([{ key: s.id, el: (st) => <HomeSteps s={s} stone={st} /> }, ...take('remote', 'reviews', 'articles', 'faq')]); break;
      case 'about': break;
      case 'contact': contact = contact || s; break;
      default: custom.push({ key: s.id, el: (st) => <div className={st ? 'm-stone' : undefined}><CustomSection s={s} /></div> });
    }
  }
  // guruhi (bazadagi bo'limi) o'chirilgan bloklar — ariza bo'limidan oldin, odatiy tartibda
  const orphans = Object.keys(blocks).filter((k) => !used.has(k)).map((k) => blocks[k]);
  const list = [...groups.flat(), ...orphans, ...custom, { key: 'branches', el: (st: boolean) => <HomeBranches s={contact} stone={st} /> }]
    .filter((x): x is Item => !!x);

  return (
    <div className="m-home">
      {error && error !== 'NOT_CONFIGURED' && (
        <div className="bg-red-50 px-4 py-2 text-center text-xs text-red-700">Ma'lumotlarni yuklashda xatolik: {error}</div>
      )}
      {hero && <HomeHero s={hero} />}
      {list.map((it, i) => <Fragment key={it.key}>{it.el(i % 2 === 1)}</Fragment>)}
      <HomeFinal s={contact} />
    </div>
  );
}
