import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Check, Heart, Pencil, RotateCcw, ShieldCheck, ShoppingCart, Trash2, Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api, dateOnly, money, shortDate } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { useAuth } from '../store/AuthContext';
import { useCart } from '../store/CartContext';
import { useWishlist } from '../store/WishlistContext';
import Stars, { StarPicker } from '../components/Stars';
import Price from '../components/Price';
import Breadcrumbs from '../components/Breadcrumbs';
import QuantityStepper from '../components/QuantityStepper';
import ProductCard from '../components/ProductCard';
import Modal from '../components/Modal';
import { ErrorState, Spinner } from '../components/Feedback';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const { hash } = useLocation();

  const [imageIndex, setImageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  const product = useAsync(() => api('/products/' + id, { auth: false }), [id]);
  const reviews = useAsync(() => api('/products/' + id + '/reviews'), [id, user?.id]);
  const related = useAsync(() => api('/products/' + id + '/related?limit=6', { auth: false }), [id]);

  useEffect(() => {
    setImageIndex(0);
    setQty(1);
  }, [id]);

  // A link straight to #reviews arrives while the product is still loading, so the
  // section does not exist yet. Scroll once it has actually rendered.
  useEffect(() => {
    if (hash !== '#reviews' || !product.data) return;
    const el = document.getElementById('reviews');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, [hash, product.data]);

  if (product.loading) return <Spinner label="Loading product" />;
  if (product.error) {
    return (
      <ErrorState
        error={product.error}
        onRetry={product.reload}
        title="We could not find that product"
      />
    );
  }

  const p = product.data;
  const wished = wishlist.has(p.id);
  const images = p.images.length ? p.images : [p.imageUrl].filter(Boolean);
  const lowStock = p.inStock && p.stock <= 5;
  const deliveryDate = new Date(Date.now() + 3 * 86400000).toISOString();

  const requireLogin = () => {
    toast('Please sign in first');
    navigate('/login', { state: { from: '/products/' + p.id } });
  };

  const addToCart = async (then) => {
    if (!user) return requireLogin();
    setBusy(true);
    try {
      await add(p.id, qty);
      if (then === 'checkout') navigate('/checkout');
      else toast.success('Added to your basket');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleWishlist = async () => {
    if (!user) return requireLogin();
    try {
      toast.success((await wishlist.toggle(p.id)) ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(err.message);
    }
  };

  // Refresh the rating shown in the header without blanking the whole page,
  // which would throw the reader away from the review they just wrote.
  const afterReviewChange = () => {
    reviews.reload();
    api('/products/' + id, { auth: false })
      .then(product.setData)
      .catch(() => {});
  };

  return (
    <div>
      <Breadcrumbs
        trail={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/products' },
          { label: p.category, to: '/products?category=' + encodeURIComponent(p.category) },
          { label: p.title },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)_320px]">
        {/* Gallery */}
        <div className="panel p-4">
          <div className="aspect-square overflow-hidden rounded bg-white">
            <img
              src={images[imageIndex]}
              alt={p.title + ' — image ' + (imageIndex + 1) + ' of ' + images.length}
              className="h-full w-full object-contain"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setImageIndex(i)}
                  aria-label={'Show image ' + (i + 1)}
                  aria-current={i === imageIndex}
                  className={
                    'h-16 w-16 overflow-hidden rounded border bg-white p-1 transition ' +
                    (i === imageIndex ? 'border-ink-900 ring-1 ring-ink-900' : 'border-ink-200 hover:border-ink-400')
                  }
                >
                  <img src={src} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="min-w-0">
          {p.brand && (
            <Link
              to={'/products?brand=' + encodeURIComponent(p.brand)}
              className="text-sm font-semibold text-link hover:underline"
            >
              Visit the {p.brand} store
            </Link>
          )}
          <h1 className="mt-1 text-2xl font-bold leading-snug tracking-tight text-ink-900">{p.title}</h1>
          {p.attribute && <p className="mt-1 text-sm text-ink-600">{p.attribute}</p>}

          <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm">
            <Stars value={p.avgRating} size={16} />
            <span className="tabular font-semibold text-ink-900">{Number(p.avgRating).toFixed(1)}</span>
            <span className="text-link hover:underline">
              {p.ratingCount.toLocaleString()} ratings
            </span>
          </a>

          <hr className="my-4 border-ink-200" />

          <Price value={p.price} oldPrice={p.oldPrice} discountPercent={p.discountPercent} size="lg" />
          {p.discountPercent ? (
            <p className="mt-1 text-sm text-success-700">
              You save {money(Number(p.oldPrice) - Number(p.price))}
            </p>
          ) : null}
          <p className="mt-1 text-xs text-ink-500">Tax included where applicable.</p>

          {p.badge && <span className="chip mt-3 inline-flex bg-ink-900 text-white">{p.badge}</span>}

          <hr className="my-4 border-ink-200" />

          <h2 className="mb-2 font-semibold text-ink-900">About this item</h2>
          <p className="text-sm leading-relaxed text-ink-700">
            {p.description || 'No description has been added for this product yet.'}
          </p>

          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
            <dt className="font-medium text-ink-500">Brand</dt>
            <dd className="text-ink-800">{p.brand || '—'}</dd>
            <dt className="font-medium text-ink-500">Category</dt>
            <dd className="text-ink-800">{p.category}</dd>
            {p.attribute && (
              <>
                <dt className="font-medium text-ink-500">Variant</dt>
                <dd className="text-ink-800">{p.attribute}</dd>
              </>
            )}
            <dt className="font-medium text-ink-500">Availability</dt>
            <dd className={p.inStock ? 'text-success-700' : 'text-danger-700'}>
              {p.inStock ? p.stock + ' in stock' : 'Out of stock'}
            </dd>
          </dl>
        </div>

        {/* Buy box */}
        <aside className="panel h-fit p-4 lg:sticky lg:top-32">
          <Price value={p.price} oldPrice={p.oldPrice} discountPercent={p.discountPercent} size="md" />

          <p className="mt-3 flex items-start gap-2 text-sm text-ink-700">
            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
            <span>
              FREE delivery <strong className="text-ink-900">{dateOnly(deliveryDate)}</strong> on orders over $50
            </span>
          </p>

          <p className="mt-3 text-sm font-semibold">
            {p.inStock ? (
              <span className="text-success-700">In stock</span>
            ) : (
              <span className="text-danger-700">Currently unavailable</span>
            )}
          </p>
          {lowStock && <p className="text-sm text-danger-600">Only {p.stock} left — order soon</p>}

          {p.inStock && (
            <div className="mt-4 flex items-center gap-3">
              <span className="text-sm text-ink-700">Quantity</span>
              <QuantityStepper value={qty} onChange={setQty} max={Math.min(20, p.stock)} />
            </div>
          )}

          <div className="mt-4 space-y-2">
            <button
              onClick={() => addToCart('cart')}
              disabled={!p.inStock || busy}
              className="btn-primary w-full"
            >
              <ShoppingCart className="h-4 w-4" /> Add to basket
            </button>
            <button
              onClick={() => addToCart('checkout')}
              disabled={!p.inStock || busy}
              className="btn-dark w-full"
            >
              Buy now
            </button>
            <button onClick={toggleWishlist} className="btn-outline w-full">
              <Heart className={'h-4 w-4 ' + (wished ? 'fill-danger-600 text-danger-600' : '')} />
              {wished ? 'Saved to wishlist' : 'Add to wishlist'}
            </button>
          </div>

          <ul className="mt-4 space-y-2 border-t border-ink-200 pt-4 text-xs text-ink-600">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" /> Secure checkout, card details never stored
            </li>
            <li className="flex items-center gap-2">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" /> 30-day returns
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 shrink-0" /> Sold and dispatched by ShopHub
            </li>
          </ul>
        </aside>
      </div>

      {/* Reviews */}
      <section id="reviews" className="mt-12 scroll-mt-32">
        <h2 className="mb-4 text-xl font-bold tracking-tight text-ink-900">Customer reviews</h2>
        {reviews.loading && <Spinner label="Loading reviews" />}
        {reviews.error && <ErrorState error={reviews.error} onRetry={reviews.reload} />}
        {reviews.data && (
          <Reviews productId={p.id} summary={reviews.data} onChanged={afterReviewChange} onLogin={requireLogin} />
        )}
      </section>

      {/* Related */}
      {related.data && related.data.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-bold tracking-tight text-ink-900">
            More in {p.category}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {related.data.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Reviews({ productId, summary, onChanged, onLogin }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const mine = summary.reviews.find((r) => r.mine);
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [saving, setSaving] = useState(false);

  const openForm = () => {
    if (!user) return onLogin();
    setForm(
      mine
        ? { rating: mine.rating, title: mine.title || '', comment: mine.comment || '' }
        : { rating: 5, title: '', comment: '' }
    );
    setOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/products/' + productId + '/reviews', { method: mine ? 'PUT' : 'POST', body: form });
      toast.success(mine ? 'Your review was updated' : 'Thanks for your review');
      setOpen(false);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const removeMine = async () => {
    if (!window.confirm('Delete your review?')) return;
    try {
      await api('/products/' + productId + '/reviews', { method: 'DELETE' });
      toast.success('Your review was deleted');
      onChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const total = summary.total || 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
      {/* Summary */}
      <div className="h-fit">
        <div className="flex items-center gap-3">
          <span className="tabular text-4xl font-bold text-ink-900">
            {Number(summary.average).toFixed(1)}
          </span>
          <div>
            <Stars value={summary.average} size={18} />
            <p className="text-sm text-ink-600">{total.toLocaleString()} ratings</p>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.breakdown[star] || 0;
            const pct = total ? Math.round((count / total) * 100) : 0;
            return (
              <li key={star} className="flex items-center gap-2 text-xs">
                <span className="tabular w-10 shrink-0 text-ink-600">{star} star</span>
                <span className="h-3 flex-1 overflow-hidden rounded-sm bg-ink-200">
                  <span className="block h-full bg-star" style={{ width: pct + '%' }} />
                </span>
                <span className="tabular w-9 shrink-0 text-right text-ink-600">{pct}%</span>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 border-t border-ink-200 pt-4">
          <p className="text-sm font-semibold text-ink-900">Share your thoughts</p>
          <p className="mb-3 text-xs text-ink-600">
            Reviews from people who bought the item here are marked as verified.
          </p>
          {mine ? (
            <div className="flex gap-2">
              <button onClick={openForm} className="btn-outline flex-1 text-sm">
                <Pencil className="h-4 w-4" /> Edit review
              </button>
              <button onClick={removeMine} className="btn-danger !px-3" aria-label="Delete your review">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button onClick={openForm} className="btn-outline w-full text-sm">
              Write a review
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div>
        {summary.reviews.length === 0 ? (
          <div className="panel px-5 py-10 text-center">
            <p className="font-semibold text-ink-900">No written reviews yet</p>
            <p className="mt-1 text-sm text-ink-600">
              {total > 0
                ? 'This product has ratings but no one has written a review yet.'
                : 'Be the first to review this product.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-5">
            {summary.reviews.map((r) => (
              <li key={r.id} className="border-b border-ink-200 pb-5 last:border-0">
                <div className="flex items-center gap-2">
                  {r.userAvatar ? (
                    <img src={r.userAvatar} alt="" className="h-7 w-7 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-200 text-xs font-bold text-ink-700">
                      {r.userName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="text-sm font-medium text-ink-800">{r.userName}</span>
                  {r.mine && <span className="chip bg-ink-100 text-ink-600">You</span>}
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Stars value={r.rating} />
                  {r.title && <span className="text-sm font-semibold text-ink-900">{r.title}</span>}
                </div>

                <p className="mt-1 text-xs text-ink-500">
                  Reviewed on {shortDate(r.createdAt)}
                  {r.updatedAt ? ' (edited)' : ''}
                </p>

                {r.verifiedPurchase && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-success-700">
                    <Check className="h-3.5 w-3.5" /> Verified purchase
                  </p>
                )}

                {r.comment && <p className="mt-2 text-sm leading-relaxed text-ink-700">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={mine ? 'Edit your review' : 'Write a review'}
      >
        <form onSubmit={submit} className="space-y-4">
          <div>
            <span className="label">Overall rating</span>
            <StarPicker value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
          </div>
          <div>
            <label className="label" htmlFor="review-title">Headline</label>
            <input
              id="review-title"
              className="field"
              maxLength={120}
              placeholder="Sum up your experience"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="label" htmlFor="review-body">Your review</label>
            <textarea
              id="review-body"
              rows={5}
              maxLength={2000}
              className="field"
              placeholder="What did you like or dislike? How did you use it?"
              value={form.comment}
              onChange={(e) => setForm({ ...form, comment: e.target.value })}
            />
            <p className="hint">{form.comment.length}/2000 characters</p>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : mine ? 'Update review' : 'Submit review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
