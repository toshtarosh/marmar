import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useSite } from '../lib/site';
import Branches from '../features/Branches';
import AREAS from '../seo/areas.json';

/** Xizmat ko'rsatish hududlari — tumanlar va qo'shni hududlar (qidiruv tizimlari uchun ham asosiy sahifa) */
export default function AreasPage() {
  const { lang, settings } = useSite();
  const ru = lang === 'ru';
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{ru ? 'География работ' : 'Xizmat koʻrsatish hududlari'}</h1>
      <p className="n-muted mt-6 max-w-3xl leading-relaxed">{ru ? AREAS.intro_ru : AREAS.intro_uz}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/buyurtma" className="btn-gold">{ru ? 'Оформить заказ' : 'Buyurtma berish'}</Link>
        <Link to="/kalkulyator" className="btn-ghost">{ru ? 'Рассчитать цену' : 'Narxni hisoblash'}</Link>
      </div>

      <div className="mt-12 space-y-10">
        {AREAS.groups.map((g) => (
          <section key={g.name_uz}>
            <h2 className="font-display text-2xl font-semibold">{ru ? g.name_ru : g.name_uz}</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {g.items.map((it) => (
                <li key={it.uz} className="n-card flex gap-3 p-4">
                  <MapPin size={18} className="n-acc mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-semibold">{ru ? it.ru : it.uz}</h3>
                    <p className="n-muted mt-1 text-sm leading-relaxed">{ru ? it.text_ru : it.text_uz}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold">{ru ? 'На других языках' : 'Boshqa tillarda'}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="n-card p-5" lang={ru ? 'uz' : 'ru'}>
            <h3 className="font-semibold">{ru ? 'Oʻzbekcha' : 'Русский'}</h3>
            <p className="n-muted mt-2 text-sm leading-relaxed">{ru ? AREAS.intro_uz : AREAS.intro_ru}</p>
          </div>
          {AREAS.other.map((o) => (
            <div key={o.lang} className="n-card p-5" lang={o.lang}>
              <h3 className="font-semibold">{o.title}</h3>
              <p className="n-muted mt-2 text-sm leading-relaxed">{o.text}</p>
            </div>
          ))}
        </div>
      </section>

      {settings.branches.some((b) => b.name_uz) && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">{ru ? 'Наши филиалы' : 'Filiallarimiz'}</h2>
          <div className="mt-4"><Branches /></div>
        </section>
      )}
    </div>
  );
}
