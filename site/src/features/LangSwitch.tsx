import { useSite } from '../lib/site';
import { cls } from '../lib/format';

/** Til almashtirgich (sayt va ilova sarlavhasida) */
export default function LangSwitch() {
  const { settings, lang, setLang } = useSite();
  if (settings.languages.length < 2) return null;
  return (
    <div className="n-lang">
      {settings.languages.map((l) => (
        <button key={l} onClick={() => setLang(l)} className={cls(lang === l && 'on')} aria-pressed={lang === l} aria-label={l === 'uz' ? "O'zbekcha" : 'Русский'}>{l === 'uz' ? "O'z" : 'Ру'}</button>
      ))}
    </div>
  );
}
