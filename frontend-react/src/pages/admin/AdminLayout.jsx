import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Package, ShoppingBag, Users } from 'lucide-react';
import Breadcrumbs from '../../components/Breadcrumbs';

const TABS = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/users', label: 'Customers', icon: Users },
];

export default function AdminLayout() {
  return (
    <div>
      <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: 'Admin' }]} />
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-ink-900">Store administration</h1>
      <p className="mb-5 text-sm text-ink-600">
        Changes here affect the live shop immediately.
      </p>

      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-ink-200">
        {TABS.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              'flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ' +
              (isActive
                ? 'border-ink-900 text-ink-900'
                : 'border-transparent text-ink-500 hover:border-ink-300 hover:text-ink-800')
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
