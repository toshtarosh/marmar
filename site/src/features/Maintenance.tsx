import { Phone } from 'lucide-react';
import { useSite } from '../lib/site';
import { phoneHref } from '../lib/format';
import { SEASON } from '../app/season';
import HeroArt from './HeroArt';

/** Sozlamalarda "Texnik ishlar" yoqilganda sayt va ilova o'rnida ko'rinadigan sahifa */
export default function Maintenance() {
  const { settings, lang } = useSite();
  const phone = settings.phones[0];
  return (
    <div className="nat nq-maint" data-season={SEASON}>
      <div className="n-backdrop" aria-hidden="true" />
      <div className="n-card nq-maint-card">
        <div className="ha-box nq-maint-art"><HeroArt /></div>
        {settings.logo ? <img src={settings.logo} alt={settings.site_name} className="mx-auto mt-6 h-16 object-contain" /> : <h1 className="section-title mt-6">{settings.site_name}</h1>}
        <p className="n-muted mt-3">{lang === 'ru' ? settings.maintenance_ru : settings.maintenance_uz}</p>
        {phone && <a href={phoneHref(phone)} className="btn-gold mt-6 w-full"><Phone size={17} />{phone}</a>}
      </div>
    </div>
  );
}
