import { useSearchParams } from 'react-router-dom';
import { useSite } from '../lib/site';
import OrderForm from './OrderForm';

export default function OrderPage() {
  const { t } = useSite();
  const [q] = useSearchParams();
  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 md:py-20">
      <div className="gold-line mb-5" />
      <h1 className="section-title">{t('order.title')}</h1>
      <p className="mb-8 mt-3 text-white/60">{t('order.subtitle')}</p>
      <OrderForm productId={q.get('product') || undefined} />
    </div>
  );
}
