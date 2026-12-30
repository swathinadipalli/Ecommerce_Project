import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShieldCheck, ShoppingCart, Trash2, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { money } from '../lib/api';
import { useCart } from '../store/CartContext';
import QuantityStepper from '../components/QuantityStepper';
import Breadcrumbs from '../components/Breadcrumbs';
import { EmptyState, Spinner } from '../components/Feedback';

export default function Cart() {
  const { cart, loading, setQuantity, remove, saveForLater, moveToCart, removeSaved } = useCart();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  const run = async (id, fn, message) => {
    setBusyId(id);
    try {
      await fn();
      if (message) toast.success(message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Spinner label="Loading your basket" />;

  const empty = cart.items.length === 0;

  return (
    <div>
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Basket' }]} />
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-ink-900">Your basket</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {empty ? (
            <EmptyState
              icon={ShoppingCart}
              title="Your basket is empty"
              text="Items you add will appear here and stay on your account across devices."
              action={{ to: '/products', label: 'Start shopping' }}
            />
          ) : (
            <div className="panel divide-y divide-ink-200">
              {cart.items.map((item) => (
                <div key={item.productId} className="flex gap-4 p-4">
                  <Link
                    to={'/products/' + item.productId}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded border border-ink-200 bg-white p-1"
                  >
                    <img src={item.imageUrl} alt={item.title} className="h-full w-full object-contain" />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex justify-between gap-4">
                      <div className="min-w-0">
                        <Link
                          to={'/products/' + item.productId}
                          className="font-medium text-ink-900 hover:text-link hover:underline"
                        >
                          {item.title}
                        </Link>
                        {item.brand && <p className="text-xs text-ink-500">{item.brand}</p>}
                        {item.attribute && <p className="text-xs text-ink-500">{item.attribute}</p>}
                        <p className="mt-1 text-xs font-semibold text-success-700">
                          {item.inStock ? 'In stock' : 'Out of stock'}
                        </p>
                        {item.inStock && item.stock <= 5 && (
                          <p className="text-xs font-semibold text-danger-600">
                            Only {item.stock} left
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="tabular font-bold text-ink-900">{money(item.lineTotal)}</p>
                        {item.quantity > 1 && (
                          <p className="tabular text-xs text-ink-500">{money(item.unitPrice)} each</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <QuantityStepper
                        value={item.quantity}
                        max={Math.min(20, item.stock)}
                        disabled={busyId === item.productId}
                        size="sm"
                        onChange={(qty) =>
                          run(item.productId, () => setQuantity(item.productId, qty))
                        }
                      />
                      <button
                        onClick={() =>
                          run(item.productId, () => saveForLater(item.productId), 'Saved for later')
                        }
                        className="text-sm font-medium text-link hover:underline"
                      >
                        Save for later
                      </button>
                      <button
                        onClick={() =>
                          run(item.productId, () => remove(item.productId), 'Removed from basket')
                        }
                        className="flex items-center gap-1 text-sm font-medium text-danger-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Saved for later */}
          {cart.savedForLater.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink-900">
                <Heart className="h-4 w-4" /> Saved for later ({cart.savedForLater.length})
              </h2>
              <div className="panel divide-y divide-ink-200">
                {cart.savedForLater.map((item) => (
                  <div key={item.productId} className="flex gap-4 p-4">
                    <Link
                      to={'/products/' + item.productId}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded border border-ink-200 bg-white p-1"
                    >
                      <img src={item.imageUrl} alt={item.title} className="h-full w-full object-contain" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex justify-between gap-4">
                        <Link
                          to={'/products/' + item.productId}
                          className="font-medium text-ink-900 hover:text-link hover:underline"
                        >
                          {item.title}
                        </Link>
                        <span className="tabular font-bold text-ink-900">{money(item.unitPrice)}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        <button
                          disabled={!item.inStock || busyId === item.productId}
                          onClick={() =>
                            run(item.productId, () => moveToCart(item.productId), 'Moved to your basket')
                          }
                          className="text-sm font-medium text-link hover:underline disabled:text-ink-400 disabled:no-underline"
                        >
                          {item.inStock ? 'Move to basket' : 'Out of stock'}
                        </button>
                        <button
                          onClick={() =>
                            run(item.productId, () => removeSaved(item.productId), 'Removed')
                          }
                          className="text-sm font-medium text-danger-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Summary */}
        {!empty && (
          <aside className="panel h-fit p-5 lg:sticky lg:top-32">
            <h2 className="mb-3 font-bold text-ink-900">Order summary</h2>

            {cart.freeShipping ? (
              <p className="mb-3 flex items-start gap-2 rounded bg-success-50 px-3 py-2 text-sm text-success-700">
                <Truck className="mt-0.5 h-4 w-4 shrink-0" />
                Your order qualifies for free delivery
              </p>
            ) : (
              <p className="mb-3 rounded bg-accent-50 px-3 py-2 text-sm text-accent-700">
                Spend {money(cart.amountToFreeShipping)} more for free delivery
              </p>
            )}

            <dl className="space-y-2 text-sm">
              <Row label={'Subtotal (' + cart.itemCount + ' item' + (cart.itemCount === 1 ? '' : 's') + ')'}>
                {money(cart.subtotal)}
              </Row>
              <Row label="Delivery">
                {cart.shippingFee > 0 ? (
                  money(cart.shippingFee)
                ) : (
                  <span className="font-semibold text-success-700">FREE</span>
                )}
              </Row>
              <Row label="Tax">{money(cart.tax)}</Row>
              <div className="border-t border-ink-200 pt-2">
                <Row label="Order total" strong>
                  {money(cart.total)}
                </Row>
              </div>
            </dl>

            <button onClick={() => navigate('/checkout')} className="btn-primary mt-4 w-full">
              Proceed to checkout
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-500">
              <ShieldCheck className="h-3.5 w-3.5" /> Payment is simulated in this demo
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}

function Row({ label, children, strong }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className={strong ? 'font-bold text-ink-900' : 'text-ink-600'}>{label}</dt>
      <dd className={'tabular ' + (strong ? 'text-lg font-bold text-ink-900' : 'font-medium text-ink-900')}>
        {children}
      </dd>
    </div>
  );
}
