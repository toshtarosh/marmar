// Kompaniya sahifalari (4-bosqich): /portfolio, /biz-haqimizda, /aloqa.
// Hammasi bazadagi real ma'lumotdan (portfolio, "about" bo'limi, filiallar, sozlamalar) va bosh sahifa bloklaridan yig'iladi.
// Statik HTML (qidiruv tizimlari uchun) — scripts/prerender.mjs, sarlavha va izoh — src/seo/pages.json.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Phone, Send } from 'lucide-react';
import { useSite } from '../lib/site';
import { phoneHref, telegramHref } from '../lib/format';
import { Md } from '../lib/md';
import Breadcrumbs from './Breadcrumbs';
import PortfolioCard from './PortfolioCard';
import { Cta } from './InfoPages';
import { HomeBranches, HomeFinal, HomeServices, HomeSteps, HomeWhy } from './HomeBlocks';

/** Sahifa boshi: yo'l ko'rsatkich, H1 va kirish matni (bosh sahifa bloklari bilan bir xil kenglikda) */
function PageTop({ label, title, lead, children }: { label: string; title: string; lead?: string; children?: ReactNode }) {
  return (
    <section className="m-sec !pb-6 !pt-10 md:!pt-14">
      <div className="m-wrap">
        <Breadcrumbs items={[{ label }]} />
        <div className="gold-line mb-5" />
        <h1 className="section-title">{title}</h1>
        {lead && <p className="m-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

/* ---------------- /portfolio ---------------- */
export function PortfolioPage() {
  const { portfolio, t, settings, ready } = useSite();
  if (!ready) return null;
  return (
    <div className="m-home">
      <PageTop label={t('nav.portfolio')} title={t('pf.page.title')} lead={t('pf.page.lead')} />
      <section className="m-sec !pt-2">
        <div className="m-wrap">
          {portfolio.length ? (
            <div className="m-grid c3">{portfolio.map((it, i) => <PortfolioCard key={it.id} it={it} eager={i < 3} />)}</div>
          ) : (
            // ish hali qo'shilmagan — uydirma namuna emas, katalog va Telegram'ga yo'naltiramiz (sahifa noindex)
            <div className="m-card p-8 text-center">
              <p className="n-muted">{t('pf.page.empty')}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/katalog" className="btn-gold">{t('btn.all_products')}<ArrowRight size={16} /></Link>
                {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Send size={16} />Telegram</a>}
              </div>
            </div>
          )}
          <Cta />
        </div>
      </section>
    </div>
  );
}

/* ---------------- /biz-haqimizda ---------------- */
export function AboutPage() {
  const { sections, block, t, ready, pages, loc } = useSite();
  if (!ready) return null;
  const about = sections.find((s) => s.type === 'about');
  const process = sections.find((s) => s.type === 'process');
  const b = about ? block(about) : null;
  // admin "Sahifalar"dagi "biz-haqimizda" yozuvi (to'liq matn) bo'lsa — sarlavha va matn shundan; bo'lmasa avvalgidek
  const sp = pages.find((p) => p.slug === 'biz-haqimizda' && p.kind !== 'article');
  const body = sp ? loc(sp, 'body') : '';
  return (
    <div className="m-home">
      <PageTop label={t('nav.about')} title={(sp && loc(sp, 'title')) || b?.title || t('nav.about')} lead={b?.body}>
        {body && <Md text={body} className="n-muted mt-6 max-w-3xl" />}
      </PageTop>
      <HomeWhy stone />
      <HomeServices />
      {process && <HomeSteps s={process} stone />}
      <HomeBranches />
      <section className="m-sec !pt-0"><div className="m-wrap"><Cta /></div></section>
    </div>
  );
}

/* ---------------- /aloqa ---------------- */
export function ContactPage() {
  const { sections, t, settings, ready } = useSite();
  if (!ready) return null;
  const contact = sections.find((s) => s.type === 'contact');
  // ish vaqti filiallar bo'limi sarlavhasida ("Har kuni 9:00 – 17:00")
  return (
    <div className="m-home">
      <PageTop label={t('nav.contact')} title={t('contact.h1')} lead={t('contact.lead')}>
        <div className="m-cta">
          {settings.phones.map((p) => <a key={p} href={phoneHref(p)} className="btn-gold"><Phone size={16} />{p}</a>)}
          {settings.telegram && <a href={telegramHref(settings.telegram)} target="_blank" rel="noopener noreferrer" className="btn-ghost"><Send size={16} />Telegram: {settings.telegram}</a>}
        </div>
      </PageTop>
      <HomeBranches s={contact} stone regions />
      <HomeFinal s={contact} />
    </div>
  );
}
