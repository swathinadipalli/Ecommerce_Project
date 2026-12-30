import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="text-5xl font-bold text-ink-300">404</p>
      <h1 className="mt-3 text-xl font-bold text-ink-900">We cannot find that page</h1>
      <p className="mt-2 text-sm text-ink-600">
        The link may be out of date, or the product may have been removed from the shop.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="btn-primary">
          Go to the home page
        </Link>
        <Link to="/products" className="btn-outline">
          Browse products
        </Link>
      </div>
    </div>
  );
}
