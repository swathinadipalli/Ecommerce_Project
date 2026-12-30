import { Heart } from 'lucide-react';
import { useWishlist } from '../store/WishlistContext';
import ProductCard from '../components/ProductCard';
import Breadcrumbs from '../components/Breadcrumbs';
import { EmptyState } from '../components/Feedback';

export default function Wishlist() {
  const { items } = useWishlist();

  return (
    <div>
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/account' }, { label: 'Wishlist' }]}
      />
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-900">Your wishlist</h1>
        <p className="text-sm text-ink-600">
          {items.length === 0
            ? 'Nothing saved yet'
            : items.length + (items.length === 1 ? ' saved item' : ' saved items')}
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          text="Select the heart on any product to keep it here for later."
          action={{ to: '/products', label: 'Discover products' }}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
