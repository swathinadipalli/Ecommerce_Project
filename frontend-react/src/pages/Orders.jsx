import { Link } from 'react-router-dom';
import { ChevronRight, Package } from 'lucide-react';
import { api, money, shortDate } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import Breadcrumbs from '../components/Breadcrumbs';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback';

export default function Orders() {
  const { data, error, loading, reload } = useAsync(() => api('/orders'), []);

  return (
    <div>
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/account' }, { label: 'Orders' }]} />
      <h1 className="mb-5 text-2xl font-bold tracking-tight text-ink-900">Your orders</h1>

      {loading && <Spinner label="Loading your orders" />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {data && data.length === 0 && (
        <EmptyState
          icon={Package}
          title="You have not placed any orders yet"
          text="When you buy something it will show up here with its delivery progress."
          action={{ to: '/products', label: 'Start shopping' }}
        />
      )}

      {data && data.length > 0 && (
        <ul className="space-y-4">
          {data.map((o) => (
            <li key={o.id} className="panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-200 bg-ink-50 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap gap-x-8 gap-y-1">
                  <Meta label="Order placed" value={shortDate(o.createdAt)} />
                  <Meta label="Total" value={money(o.total)} />
                  <Meta label="Order number" value={o.orderNumber} />
                </div>
                <StatusBadge status={o.status} />
              </div>

              <Link
                to={'/orders/' + o.id}
                className="flex items-center gap-4 p-4 transition hover:bg-ink-50"
              >
                {o.previewImage && (
                  <img
                    src={o.previewImage}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded border border-ink-200 bg-white object-contain p-1"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink-900">{o.previewTitle}</p>
                  <p className="text-sm text-ink-600">
                    {o.itemCount === 1
                      ? '1 product'
                      : o.itemCount + ' products'}
                    {o.unitCount !== o.itemCount ? ' · ' + o.unitCount + ' items' : ''}
                  </p>
                  {o.estimatedDelivery && o.status !== 'CANCELLED' && (
                    <p className="mt-0.5 text-sm text-ink-600">
                      {o.status === 'DELIVERED' ? 'Delivered on ' : 'Arriving by '}
                      <strong className="text-ink-900">{shortDate(o.estimatedDelivery)}</strong>
                    </p>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Meta({ label, value }) {
  return (
    <span>
      <span className="block uppercase tracking-wide text-ink-500">{label}</span>
      <span className="block font-semibold text-ink-800">{value}</span>
    </span>
  );
}
