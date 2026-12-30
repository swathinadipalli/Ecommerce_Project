import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { useAuth } from '../store/AuthContext';
import { useCart } from '../store/CartContext';
import { useWishlist } from '../store/WishlistContext';
import Stars from './Stars';
import Price from './Price';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { add } = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const wished = wishlist.has(product.id);
  const lowStock = product.inStock && product.stock <= 5;

  const requireLogin = () => {
    toast('Please sign in first');
    navigate('/login', { state: { from: `/products/${product.id}` } });
  };

  const addToCart = async () => {
    if (!user) return requireLogin();
    setBusy(true);
    try {
      await add(product.id, 1);
      toast.success('Added to basket');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleWishlist = async () => {
    if (!user) return requireLogin();
    try {
      toast.success((await wishlist.toggle(product.id)) ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <article className="panel group flex flex-col overflow-hidden transition hover:shadow-pop">
      <div className="relative">
        <Link
          to={`/products/${product.id}`}
          className="block aspect-square overflow-hidden bg-white p-3"
          tabIndex={-1}
        >
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {product.badge && (
          <span className="absolute left-2 top-2 chip bg-ink-900 text-white">{product.badge}</span>
        )}

        <button
          onClick={toggleWishlist}
          aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={wished}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-ink-200 bg-white/90 text-ink-500 transition hover:text-danger-600"
        >
          <Heart className={`h-4 w-4 ${wished ? 'fill-danger-600 text-danger-600' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-ink-100 p-3">
        {product.brand && (
          <p className="text-2xs font-semibold uppercase tracking-wide text-ink-500">{product.brand}</p>
        )}
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-ink-900">
          <Link to={`/products/${product.id}`} className="hover:text-link hover:underline">
            {product.title}
          </Link>
        </h3>
        {product.attribute && <p className="text-xs text-ink-500">{product.attribute}</p>}

        <Link
          to={`/products/${product.id}#reviews`}
          className="flex items-center gap-1.5 text-xs text-ink-600 hover:text-link"
        >
          <Stars value={product.avgRating} />
          <span className="tabular">{Number(product.avgRating).toFixed(1)}</span>
          <span className="text-ink-400">({product.ratingCount.toLocaleString()})</span>
        </Link>

        <div className="mt-auto pt-1">
          <Price
            value={product.price}
            oldPrice={product.oldPrice}
            discountPercent={product.discountPercent}
            size="md"
          />
          {!product.inStock ? (
            <p className="mt-1 text-xs font-semibold text-danger-600">Out of stock</p>
          ) : lowStock ? (
            <p className="mt-1 text-xs font-semibold text-danger-600">Only {product.stock} left</p>
          ) : (
            <p className="mt-1 text-xs text-success-700">In stock</p>
          )}

          <button
            onClick={addToCart}
            disabled={!product.inStock || busy}
            className="btn-primary mt-2.5 w-full !py-2 text-sm"
          >
            <ShoppingCart className="h-4 w-4" />
            {product.inStock ? 'Add to basket' : 'Unavailable'}
          </button>
        </div>
      </div>
    </article>
  );
}
