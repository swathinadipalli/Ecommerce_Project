import { Link } from 'react-router-dom';
import { ArrowUp, CreditCard, RotateCcw, ShieldCheck, Truck } from 'lucide-react';

const PROMISES = [
  { icon: Truck, title: 'Free delivery over $50', text: 'Standard delivery in 3 working days.' },
  { icon: RotateCcw, title: '30-day returns', text: 'Change your mind? Send it back for a refund.' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'We never store your full card number.' },
  { icon: CreditCard, title: 'Pay your way', text: 'Card payment or cash on delivery.' },
];

export default function Footer() {
  return (
    <footer className="mt-12">
      {/* Promises sit directly above the footer so they are seen before checkout. */}
      <div className="border-y border-ink-200 bg-white">
        <div className="mx-auto grid max-w-shell gap-4 px-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-700" />
              <div>
                <p className="text-sm font-semibold text-ink-900">{title}</p>
                <p className="text-xs text-ink-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full bg-ink-700 py-2.5 text-center text-sm font-medium text-white hover:bg-ink-600"
      >
        <ArrowUp className="mr-1 inline h-3.5 w-3.5" /> Back to top
      </button>

      <div className="bg-ink-900 text-ink-300">
        <div className="mx-auto grid max-w-shell gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="mb-3 font-semibold text-white">Shop</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/products" className="hover:text-white hover:underline">All products</Link></li>
              <li><Link to="/products?deals=true" className="hover:text-white hover:underline">Today's deals</Link></li>
              <li><Link to="/products?sort=rating" className="hover:text-white hover:underline">Top rated</Link></li>
              <li><Link to="/products?sort=newest" className="hover:text-white hover:underline">New arrivals</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-white">Your account</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/account" className="hover:text-white hover:underline">Account details</Link></li>
              <li><Link to="/orders" className="hover:text-white hover:underline">Orders and tracking</Link></li>
              <li><Link to="/account/addresses" className="hover:text-white hover:underline">Address book</Link></li>
              <li><Link to="/wishlist" className="hover:text-white hover:underline">Wishlist</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-white">Help</p>
            <ul className="space-y-2 text-sm">
              <li><Link to="/help/delivery" className="hover:text-white hover:underline">Delivery information</Link></li>
              <li><Link to="/help/returns" className="hover:text-white hover:underline">Returns and refunds</Link></li>
              <li><Link to="/help/payments" className="hover:text-white hover:underline">Payment and security</Link></li>
              <li><Link to="/help/contact" className="hover:text-white hover:underline">Contact us</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 font-semibold text-white">About ShopHub</p>
            <p className="text-sm leading-relaxed">
              A demonstration storefront built with Spring Boot and React. Orders are real in the
              database, but payments are simulated and nothing is shipped.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 text-center text-xs">
          © {new Date().getFullYear()} ShopHub. Prices include tax where applicable.
        </div>
      </div>
    </footer>
  );
}
