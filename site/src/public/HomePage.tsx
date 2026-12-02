import { useSite } from '../lib/site';
import { RenderSection } from './sections';

export default function HomePage() {
  const { sections, error } = useSite();
  return (
    <>
      {error && error !== 'NOT_CONFIGURED' && (
        <div className="bg-red-900/40 px-4 py-2 text-center text-xs text-red-200">Ma'lumotlarni yuklashda xatolik: {error}</div>
      )}
      {sections.map((s) => <RenderSection key={s.id} s={s} />)}
    </>
  );
}
