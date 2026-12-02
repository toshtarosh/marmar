import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <div className="font-display text-7xl text-gold-500/40">404</div>
      <p className="mt-4 text-white/60">Sahifa topilmadi · Страница не найдена</p>
      <Link to="/" className="btn-gold mt-8">MARMAR</Link>
    </div>
  );
}
