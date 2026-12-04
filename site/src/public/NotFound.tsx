import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <div className="section-title !text-7xl n-acc">404</div>
      <p className="n-muted mt-4">Sahifa topilmadi · Страница не найдена</p>
      <Link to="/" className="btn-gold mt-8">MARMAR</Link>
    </div>
  );
}
