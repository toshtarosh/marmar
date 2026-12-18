import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Mountain } from 'lucide-react';
import { useSite } from '../lib/site';
import { Img } from '../lib/img';
import type { PortfolioItem } from '../lib/types';

export const PF_SIZES = '(min-width: 1000px) 400px, (min-width: 640px) 46vw, 92vw';

/** Bajarilgan ish kartasi: foto, nomi, materiali, o'lchami, dizayni, hududi va "Shunga o'xshashini buyurtma qilish" */
export default function PortfolioCard({ it, eager }: { it: PortfolioItem; eager?: boolean }) {
  const { loc, t } = useSite();
  const title = loc(it, 'title');
  const img = it.images[0];
  const rows = ([
    ['pf.material', loc(it, 'material')],
    ['pf.size', it.size],
    ['pf.design', loc(it, 'design')],
    ['pf.region', loc(it, 'region')],
  ] as const).filter((r) => r[1]);
  const q = new URLSearchParams({ ish: it.id });
  if (it.product_id) q.set('product', it.product_id);
  return (
    <article className="m-card m-pf flex flex-col">
      <div className="ph">
        {img
          ? <Img src={img} sizes={PF_SIZES} alt={loc(it, 'alt') || title} loading={eager ? 'eager' : 'lazy'} />
          : <span className="grid h-full w-full place-items-center text-[color:var(--ink3)]"><Mountain size={40} strokeWidth={1.6} /></span>}
      </div>
      <h3 className="mt-3.5">{title}</h3>
      {rows.length > 0 && <dl>{rows.map(([k, v]) => <Fragment key={k}><dt>{t(k)}</dt><dd>{v}</dd></Fragment>)}</dl>}
      <Link to={`/buyurtma?${q}`} className="m-card-btn mt-auto w-full whitespace-normal py-2 text-center" style={{ marginTop: 16 }}>{t('pf.order')}</Link>
    </article>
  );
}
