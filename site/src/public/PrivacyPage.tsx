import { useSite } from '../lib/site';
import { getConsent, setConsent } from '../lib/tracking';
import { useState } from 'react';

export default function PrivacyPage() {
  const { settings, lang, t } = useSite();
  const [c, setC] = useState(getConsent());
  const text = lang === 'ru' ? settings.privacy.policy_ru : settings.privacy.policy_uz;
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{t('privacy.title')}</h1>
      <div className="mt-8 whitespace-pre-line leading-relaxed text-white/70">{text}</div>
      <div className="mt-10 flex flex-wrap items-center gap-3 rounded-2xl border border-white/5 bg-granite-900 p-5 text-sm text-white/70">
        <span className="flex-1">{t('cookie.text')}</span>
        <button className={c === 'yes' ? 'btn-gold !py-2' : 'btn-ghost !py-2'} onClick={() => { setConsent('yes'); setC('yes'); }}>{t('cookie.accept')}</button>
        <button className={c === 'no' ? 'btn-gold !py-2' : 'btn-ghost !py-2'} onClick={() => { setConsent('no'); setC('no'); }}>{t('cookie.decline')}</button>
      </div>
    </div>
  );
}
