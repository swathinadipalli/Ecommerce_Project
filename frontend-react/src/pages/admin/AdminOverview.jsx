import { Link } from 'react-router-dom';
import { AlertTriangle, Banknote, Package, ShoppingBag, Users } from 'lucide-react';
import { api, money } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import StatusBadge from '../../components/StatusBadge';
import { ErrorState, Spinner } from '../../components/Feedback';

export default function AdminOverview() {
  const { data, error, loading, reload } = useAsync(() => api('/admin/stats'), []);

  if (loading) return <Spinner label="Loading store figures" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const cards = [
    { label: 'Revenue', value: money(data.revenue), icon: Banknote, note: 'Excludes cancelled orders' },
    { label: 'Orders', value: data.orders.toLocaleString(), icon: ShoppingBag, to: '/admin/orders' },
    { label: 'Products', value: data.products.toLocaleString(), icon: Package, to: '/admin/products' },
    { label: 'Customers', value: data.users.toLocaleString(), icon: Users, to: '/admin/users' },
  ];

  const statuses = Object.entries(data.ordersByStatus).filter(([, count]) => count > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, note, to }) => {
          const card = (
            <div className="panel h-full p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-ink-600">{label}</span>
                <Icon className="h-4 w-4 text-ink-400" />
              </div>
              <p className="tabular mt-2 text-3xl font-bold text-ink-900">{value}</p>
              {note && <p className="mt-1 text-xs text-ink-500">{note}</p>}
            </div>
          );
          return to ? (
            <Link key={label} to={to} className="block transition hover:shadow-pop">
              {card}
            </Link>
          ) : (
            <div key={label}>{card}</div>
          );
        })}
      </div>

      {data.lowStock > 0 && (
        <Link
          to="/admin/products"
          className="flex items-start gap-3 rounded-md border border-accent-200 bg-accent-50 p-4 transition hover:shadow-pop"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
          <div>
            <p className="font-semibold text-accent-700">
              {data.lowStock} {data.lowStock === 1 ? 'product is' : 'products are'} low on stock
            </p>
            <p className="text-sm text-ink-700">
              Five or fewer units remaining. Restock before they sell out.
            </p>
          </div>
        </Link>
      )}

      <section className="panel p-5">
        <h2 className="mb-3 font-bold text-ink-900">Orders by status</h2>
        {statuses.length === 0 ? (
          <p className="text-sm text-ink-600">No orders have been placed yet.</p>
        ) : (
          <ul className="space-y-2">
            {statuses.map(([status, count]) => {
              const pct = Math.round((count / data.orders) * 100);
              return (
                <li key={status} className="flex items-center gap-3">
                  <span className="w-36 shrink-0">
                    <StatusBadge status={status} />
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-sm bg-ink-200">
                    <span className="block h-full bg-ink-700" style={{ width: pct + '%' }} />
                  </span>
                  <span className="tabular w-10 shrink-0 text-right text-sm font-semibold text-ink-800">
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
