// Saytdagi yangi sahifalar: konstruktor, kalkulyator, kuzatish, yangiliklar, sharhlar.
// Alohida yuklanadi (lazy) — bosh sahifa tezroq ochiladi.
import type { ReactNode } from 'react';
import { useSite } from '../lib/site';
import Constructor from '../features/Constructor';
import Calculator from '../features/Calculator';
import SillOrder from '../features/Sill';
import Tracker from '../features/Tracker';
import { NewsDetail, NewsList } from '../features/News';
import { ReviewsBlock } from '../features/Reviews';

function Wrap({ title, sub, children, narrow }: { title: string; sub?: string; children: ReactNode; narrow?: boolean }) {
  return (
    <div className={`mx-auto px-4 py-10 sm:px-6 md:py-16 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>
      <div className="mb-7 max-w-2xl md:mb-10">
        <div className="gold-line mb-4" />
        <h1 className="section-title">{title}</h1>
        {sub && <p className="n-muted mt-3 text-base md:text-lg">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function ConstructorPage() {
  const { t } = useSite();
  return <Wrap title={t('con.title')} sub={t('con.sub')}><Constructor orderPath="/buyurtma" /></Wrap>;
}

export function CalculatorPage() {
  const { t } = useSite();
  return <Wrap title={t('calc.title')} sub={t('calc.sub')} narrow><Calculator orderPath="/buyurtma" /></Wrap>;
}

export function SillPage() {
  const { t } = useSite();
  return <Wrap title={t('sill.title')} sub={t('sill.sub')}><SillOrder orderPath="/buyurtma" /></Wrap>;
}

export function TrackPage() {
  const { t } = useSite();
  return <Wrap title={t('track.title')} sub={t('track.sub')} narrow><Tracker /></Wrap>;
}

export function NewsPage() {
  const { t } = useSite();
  return <Wrap title={t('news.title')}><NewsList /></Wrap>;
}

export function NewsItemPage() {
  return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-16"><NewsDetail orderPath="/buyurtma" /></div>;
}

export function ReviewsPage() {
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-16"><ReviewsBlock limit={100} link={false} /></div>;
}
