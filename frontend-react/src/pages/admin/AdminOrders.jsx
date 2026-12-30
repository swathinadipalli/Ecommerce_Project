import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, dateTime, money } from '../../lib/api';
import { useAsync } from '../../lib/useAsync';
import StatusBadge, { statusLabel } from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { EmptyState, ErrorState, Spinner } from '../../components/Feedback';

/** Only forward moves are offered, matching the rules the backend enforces. */
const NEXT = {
  PLACED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export default function AdminOrders() {
  const { data, error, loading, reload } = useAsync(() => api('/admin/orders'), []);
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const openEditor = (order) => {
    setEditing(order);
    setStatus(NEXT[order.status][0] || '');
    setNote('');
  };

  const save = async () => {
    setSaving(true);
    try {
      await api('/admin/orders/' + editing.id + '/status', {
        method: 'PATCH',
        body: { status, note: note || null },
      });
      toast.success('Order ' + editing.orderNumber + ' updated');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading orders" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (data.length === 0) {
    return <EmptyState title="No orders yet" text="Orders placed by customers will appear here." />;
  }

  return (
    <>
      <div className="panel overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-ink-200 bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Order</th>
              <th className="px-4 py-2.5 font-semibold">Customer</th>
              <th className="px-4 py-2.5 font-semibold">Items</th>
              <th className="px-4 py-2.5 text-right font-semibold">Total</th>
              <th className="px-4 py-2.5 font-semibold">Status</th>
              <th className="px-4 py-2.5 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {data.map((o) => (
              <tr key={o.id} className="align-top hover:bg-ink-50">
                <td className="px-4 py-3">
                  <Link to={'/orders/' + o.id} className="font-semibold text-link hover:underline">
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-ink-500">{dateTime(o.createdAt)}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink-900">{o.customerName}</p>
                  <p className="text-xs text-ink-500">{o.customerEmail}</p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {o.city}, {o.postalCode}
                  </p>
                </td>
                <td className="max-w-xs px-4 py-3 text-xs text-ink-600">
                  {o.items.map((i, idx) => (
                    <span key={idx} className="block truncate">
                      {i.quantity} × {i.title}
                    </span>
                  ))}
                </td>
                <td className="tabular px-4 py-3 text-right font-semibold">{money(o.total)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                  <p className="mt-1 text-xs text-ink-500">
                    {o.paymentMethod === 'CARD' ? (o.cardBrand || 'Card') + ' ••••' + o.cardLast4 : 'Cash on delivery'}
                  </p>
                </td>
                <td className="px-4 py-3 text-right">
                  {NEXT[o.status].length > 0 ? (
                    <button onClick={() => openEditor(o)} className="btn-outline !px-3 !py-1.5 text-xs">
                      Update
                    </button>
                  ) : (
                    <span className="text-xs text-ink-400">Closed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? 'Update ' + editing.orderNumber : ''}
        footer={
          <>
            <button onClick={() => setEditing(null)} className="btn-outline">
              Cancel
            </button>
            <button onClick={save} disabled={saving || !status} className="btn-primary">
              {saving ? 'Saving…' : 'Update order'}
            </button>
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              Currently <StatusBadge status={editing.status} />
            </p>

            <div>
              <label className="label" htmlFor="new-status">Move to</label>
              <select
                id="new-status"
                className="field"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {NEXT[editing.status].map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label" htmlFor="note">Note for the customer (optional)</label>
              <input
                id="note"
                className="field"
                maxLength={300}
                placeholder="Left with the concierge"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <p className="hint">This appears on the customer's tracking timeline.</p>
            </div>

            {status === 'CANCELLED' && (
              <p className="rounded border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-700">
                Cancelling returns every item in this order to stock. It cannot be undone.
              </p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
