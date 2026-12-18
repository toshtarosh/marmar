import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useSite } from '../lib/site';

/**
 * Yo'l ko'rsatkich: Bosh sahifa › Katalog › ...
 * Statik HTML'dagi BreadcrumbList (Schema.org, scripts/prerender.mjs) bilan bir xil tartibda.
 * Oxirgi element — joriy sahifa (havolasiz).
 */
export default function Breadcrumbs({ items }: { items: { to?: string; label: string }[] }) {
  const { lang } = useSite();
  const all = [{ to: '/', label: lang === 'ru' ? 'Главная' : 'Bosh sahifa' }, ...items];
  return (
    <nav aria-label={lang === 'ru' ? 'Навигационная цепочка' : 'Sahifa yoʻli'} className="n-muted mb-5 text-[13px] font-semibold">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {all.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <li aria-hidden="true"><ChevronRight size={13} className="opacity-60" /></li>}
            <li className="min-w-0">
              {c.to && i < all.length - 1
                ? <Link to={c.to} className="hover:text-[color:var(--acc)] hover:underline">{c.label}</Link>
                : <span aria-current="page" className="text-[color:var(--ink2)]">{c.label}</span>}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}
