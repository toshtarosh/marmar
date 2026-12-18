import { useSearchParams } from 'react-router-dom';
import { useSite } from '../lib/site';
import OrderForm from './OrderForm';

export default function OrderPage() {
  const { t, portfolio, loc, lang } = useSite();
  const [q] = useSearchParams();
  // portfolio kartasidan ("Shunga o'xshashini buyurtma qilish") kelganda — ish nomi izohga yoziladi
  const ish = q.get('ish') ? portfolio.find((x) => x.id === q.get('ish')) : undefined;
  const note = ish ? `${lang === 'ru' ? 'Хочу похожий на работу' : 'Shu ishga oʻxshashini xohlayman'}: ${loc(ish, 'title')}` : undefined;
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{t('order.title')}</h1>
      <p className="n-muted mb-8 mt-3">{t('order.subtitle')}</p>
      <OrderForm productId={q.get('product') || undefined} initialComment={note} />
    </div>
  );
}
