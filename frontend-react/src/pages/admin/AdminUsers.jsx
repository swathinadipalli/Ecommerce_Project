import { useState } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, shortDate } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import Modal from '../../components/Modal';
import { ErrorState, Spinner } from '../../components/Feedback';

export default function AdminUsers() {
  const { data, error, loading, reload } = useAsync(() => api('/admin/users'), []);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const changeRole = async () => {
    setSaving(true);
    const nextRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    try {
      await api('/admin/users/' + target.id + '/role', { method: 'PATCH', body: { role: nextRole } });
      toast.success(
        target.name + (nextRole === 'ADMIN' ? ' can now manage the store' : ' is now a standard customer')
      );
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading customers" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <>
      <div className="panel overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Customer</th>
              <th className="px-4 py-2.5 font-semibold">Phone</th>
              <th className="px-4 py-2.5 font-semibold">Joined</th>
              <th className="px-4 py-2.5 text-right font-semibold">Orders</th>
              <th className="px-4 py-2.5 font-semibold">Role</th>
              <th className="px-4 py-2.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {data.map((u) => (
              <tr key={u.id} className="hover:bg-ink-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-200 text-ink-600">
                        <User className="h-4 w-4" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-medium text-ink-900">{u.name}</p>
                      <p className="truncate text-xs text-ink-500">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-ink-600">{u.phone || '—'}</td>
                <td className="px-4 py-3 text-ink-600">{u.createdAt ? shortDate(u.createdAt) : '—'}</td>
                <td className="tabular px-4 py-3 text-right text-ink-800">{u.orderCount}</td>
                <td className="px-4 py-3">
                  {u.role === 'ADMIN' ? (
                    <span className="chip bg-ink-900 text-white">
                      <ShieldCheck className="h-3 w-3" /> Admin
                    </span>
                  ) : (
                    <span className="chip bg-ink-100 text-ink-700">Customer</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => setTarget(u)} className="btn-outline !px-3 !py-1.5 text-xs">
                    {u.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target?.role === 'ADMIN' ? 'Remove admin access?' : 'Grant admin access?'}
        footer={
          <>
            <button onClick={() => setTarget(null)} className="btn-outline">
              Cancel
            </button>
            <button onClick={changeRole} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Confirm'}
            </button>
          </>
        }
      >
        {target && (
          <p className="text-sm text-ink-700">
            {target.role === 'ADMIN' ? (
              <>
                <strong>{target.name}</strong> will lose access to this dashboard and become a standard
                customer.
              </>
            ) : (
              <>
                <strong>{target.name}</strong> will be able to add and delete products, see every order
                and change other people's roles. Only grant this to people you trust.
              </>
            )}
          </p>
        )}
      </Modal>
    </>
  );
}
