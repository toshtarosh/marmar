// Ilovadagi yangi sahifalar (alohida yuklanadi)
import type { ReactNode } from 'react';
import { useSite } from '../../lib/site';
import Constructor from '../../features/Constructor';
import Calculator from '../../features/Calculator';
import SillOrder from '../../features/Sill';
import Tracker from '../../features/Tracker';
import { NewsDetail, NewsList } from '../../features/News';
import { ReviewsBlock } from '../../features/Reviews';

function Page({ title, sub, children }: { title?: string; sub?: string; children: ReactNode }) {
  return (
    <div className="px-4 pt-3">
      {title && <h1 className="n-title">{title}</h1>}
      {sub && <p className="n-muted mt-1.5 text-[14.5px] leading-snug">{sub}</p>}
      <div className={title ? 'mt-4' : ''}>{children}</div>
    </div>
  );
}

export function AppConstructor() {
  const { t } = useSite();
  return <Page title={t('con.title')} sub={t('con.sub')}><Constructor orderPath="/ariza" compact /></Page>;
}
export function AppCalculator() {
  const { t } = useSite();
  return <Page title={t('calc.title')} sub={t('calc.sub')}><Calculator orderPath="/ariza" /></Page>;
}
export function AppSill() {
  const { t } = useSite();
  return <Page title={t('sill.title')} sub={t('sill.sub')}><SillOrder orderPath="/ariza" /></Page>;
}
export function AppTrack() {
  const { t } = useSite();
  return <Page title={t('track.title')} sub={t('track.sub')}><Tracker /></Page>;
}
export function AppNews() {
  const { t } = useSite();
  return <Page title={t('news.title')}><NewsList /></Page>;
}
export function AppNewsItem() {
  return <Page><NewsDetail orderPath="/ariza" /></Page>;
}
export function AppReviews() {
  return <Page><ReviewsBlock limit={100} link={false} /></Page>;
}
