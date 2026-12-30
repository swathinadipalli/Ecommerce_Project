import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, CreditCard, MapPin, Printer, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, dateTime, money, shortDate } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import Breadcrumbs from '../components/Breadcrumbs';
import StatusBadge, { statusLabel } from '../components/StatusBadge';
import Modal from '../components/Modal';
import { ErrorState, Spinner } from '../components/Feedback';

const TRACK = ['PLACED', 'PROCESSING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const justPlaced = params.get('placed') === '1';

  const { data: order, error, loading, reload, setData } = useAsync(() => api('/orders/' + id), [id]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  if (loading) return <Spinner label="Loading your order" />;
  if (error) return <ErrorState error={error} onRetry={reload} title="We could not find that order" />;

  const cancelled = order.status === 'CANCELLED';
  const currentStep = TRACK.indexOf(order.status);

  const cancel = async () => {
    setCancelling(true);
    try {
      setData(await api('/orders/' + id + '/cancel', { method: 'POST' }));
      setConfirmOpen(false);
      toast.success('Your order was cancelled');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div>
      <Breadcrumbs
        trail={[
          { label: 'Home', to: '/' },
          { label: 'Your orders', to: '/orders' },
          { label: order.orderNumber },
        ]}
      />

      {justPlaced && !cancelled && (
        <div className="mb-5 flex items-start gap-3 rounded-md border border-success-200 bg-success-50 p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-600" />
          <div>
            <h2 className="font-bold text-success-700">Thank you, your order is confirmed</h2>
            <p className="mt-0.5 text-sm text-ink-700">
              We have emailed a confirmation to {order.customerEmail}. You can track progress on this page.
            </p>
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Order {order.orderNumber}</h1>
          <p className="text-sm text-ink-600">Placed on {dateTime(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={order.status} />
          <button onClick={() => window.print()} className="btn-outline !px-3 !py-2 text-sm">
            <Printer className="h-4 w-4" /> Print
          </button>
          {order.cancellable && (
            <button onClick={() => setConfirmOpen(true)} className="btn-danger !px-3 !py-2 text-sm">
              Cancel order
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {/* Tracking */}
          <section className="panel p-5">
            <h2 className="mb-4 font-bold text-ink-900">Delivery progress</h2>

            {cancelled ? (
              <p className="flex items-center gap-2 rounded bg-danger-50 px-3 py-2.5 text-sm text-danger-700">
                <XCircle className="h-4 w-4 shrink-0" />
                This order was cancelled and the items were returned to stock.
              </p>
            ) : (
              <>
                <ol className="mb-6 grid grid-cols-5 gap-1">
                  {TRACK.map((s, i) => (
                    <li key={s} className="flex flex-col items-center text-center">
                      <span
                        className={
                          'grid h-8 w-8 place-items-center rounded-full ' +
                          (i <= currentStep ? 'bg-success-600 text-white' : 'bg-ink-200 text-ink-400')
                        }
                      >
                        {i <= currentStep ? <Check className="h-4 w-4" /> : <span className="text-xs">{i + 1}</span>}
                      </span>
                      <span
                        className={
                          'mt-1.5 text-2xs font-semibold uppercase leading-tight tracking-wide ' +
                          (i <= currentStep ? 'text-ink-800' : 'text-ink-400')
                        }
                      >
                        {statusLabel(s)}
                      </span>
                    </li>
                  ))}
                </ol>

                {order.estimatedDelivery && (
                  <p className="mb-4 rounded bg-ink-50 px-3 py-2 text-sm text-ink-700">
                    {order.status === 'DELIVERED' ? 'Delivered on ' : 'Estimated delivery '}
                    <strong className="text-ink-900">{shortDate(order.estimatedDelivery)}</strong>
                  </p>
                )}
              </>
            )}

            <ol className="space-y-4 border-l-2 border-ink-200 pl-5">
              {[...order.timeline].reverse().map((e, i) => (
                <li key={i} className="relative">
                  <span
                    className={
                      'absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white ' +
                      (i === 0 ? 'bg-ink-900' : 'bg-ink-300')
                    }
                  />
                  <p className="text-sm font-medium text-ink-900">{e.note}</p>
                  <p className="text-xs text-ink-500">{dateTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Items */}
          <section className="panel p-5">
            <h2 className="mb-3 font-bold text-ink-900">
              {order.items.length === 1 ? '1 product' : order.items.length + ' products'}
            </h2>
            <ul className="divide-y divide-ink-200">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex items-center gap-4 py-3">
                  {i.imageUrl && (
                    <img
                      src={i.imageUrl}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded border border-ink-200 bg-white object-contain p-1"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link
                        to={'/products/' + i.productId}
                        className="font-medium text-ink-900 hover:text-link hover:underline"
                      >
                        {i.title}
                      </Link>
                    ) : (
                      <span className="font-medium text-ink-900">{i.title}</span>
                    )}
                    {i.brand && <p className="text-xs text-ink-500">{i.brand}</p>}
                    <p className="tabular text-sm text-ink-600">
                      {money(i.unitPrice)} × {i.quantity}
                    </p>
                  </div>
                  <span className="tabular font-semibold text-ink-900">{money(i.lineTotal)}</span>
                  {i.productId && order.status === 'DELIVERED' && (
                    <Link to={'/products/' + i.productId + '#reviews'} className="btn-outline !py-1.5 text-xs">
                      Write a review
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Invoice-style sidebar */}
        <aside className="space-y-4">
          <section className="panel p-5">
            <h2 className="mb-3 font-bold text-ink-900">Order summary</h2>
            <dl className="space-y-2 text-sm">
              <Row label="Items">{money(order.subtotal)}</Row>
              <Row label="Delivery">
                {order.shippingFee > 0 ? money(order.shippingFee) : <span className="font-semibold text-success-700">FREE</span>}
              </Row>
              <Row label="Tax">{money(order.tax)}</Row>
              <div className="border-t border-ink-200 pt-2">
                <Row label="Order total" strong>{money(order.total)}</Row>
              </div>
            </dl>
          </section>

          <section className="panel p-5">
            <h2 className="mb-2 flex items-center gap-2 font-bold text-ink-900">
              <MapPin className="h-4 w-4" /> Delivery address
            </h2>
            <address className="text-sm not-italic leading-relaxed text-ink-700">
              <span className="block font-semibold text-ink-900">{order.fullName}</span>
              {order.addressLine}
              {order.addressLine2 ? <>, {order.addressLine2}</> : null}
              <br />
              {order.city}, {order.state} {order.postalCode}
              <br />
              {order.country}
              <br />
              <span className="text-ink-500">{order.phone}</span>
            </address>
            {order.deliveryNote && (
              <p className="mt-2 rounded bg-ink-50 px-2.5 py-1.5 text-xs text-ink-600">
                Note: {order.deliveryNote}
              </p>
            )}
          </section>

          <section className="panel p-5">
            <h2 className="mb-2 flex items-center gap-2 font-bold text-ink-900">
              <CreditCard className="h-4 w-4" /> Payment
            </h2>
            <p className="text-sm text-ink-700">
              {order.paymentMethod === 'CARD'
                ? (order.cardBrand || 'Card') + ' ending in ' + order.cardLast4
                : 'Cash on delivery'}
            </p>
            <p className="mt-1 text-xs text-ink-500">
              {order.paid ? 'Payment received' : 'Payable on delivery'}
            </p>
          </section>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Cancel this order?"
        footer={
          <>
            <button onClick={() => setConfirmOpen(false)} className="btn-outline">
              Keep order
            </button>
            <button onClick={cancel} disabled={cancelling} className="btn-danger">
              {cancelling ? 'Cancelling…' : 'Yes, cancel it'}
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          Order <strong>{order.orderNumber}</strong> will be cancelled and every item returned to stock.
          This cannot be undone, but you can place a new order at any time.
        </p>
      </Modal>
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
