import { useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import AddressForm from '../components/AddressForm';
import Breadcrumbs from '../components/Breadcrumbs';
import Modal from '../components/Modal';
import { EmptyState, ErrorState, Spinner } from '../components/Feedback';

export default function Addresses() {
  const { data, error, loading, reload } = useAsync(() => api('/addresses'), []);
  const [editing, setEditing] = useState(null); // null | {} (new) | address
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const makeDefault = async (a) => {
    try {
      await api('/addresses/' + a.id + '/default', { method: 'PATCH' });
      reload();
      toast.success('Default address updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api('/addresses/' + deleting.id, { method: 'DELETE' });
      setDeleting(null);
      reload();
      toast.success('Address deleted');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Your account', to: '/account' }, { label: 'Addresses' }]}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">Address book</h1>
          <p className="text-sm text-ink-600">Your default address is pre-selected at checkout.</p>
        </div>
        <button onClick={() => setEditing({})} className="btn-primary">
          <Plus className="h-4 w-4" /> Add address
        </button>
      </div>

      {loading && <Spinner label="Loading your addresses" />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {!loading && data && data.length === 0 && (
        <EmptyState
          icon={MapPin}
          title="No addresses saved yet"
          text="Add an address so checkout can be quick next time."
        />
      )}

      {!loading && data && data.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((a) => (
            <div
              key={a.id}
              className={'panel flex flex-col p-4 ' + (a.defaultAddress ? 'ring-1 ring-ink-900' : '')}
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="chip bg-ink-100 text-ink-700">{a.type}</span>
                {a.defaultAddress && <span className="chip bg-ink-900 text-white">Default</span>}
              </div>

              <address className="flex-1 text-sm not-italic leading-relaxed text-ink-700">
                <span className="block font-semibold text-ink-900">{a.fullName}</span>
                {a.line1}
                {a.line2 ? <>, {a.line2}</> : null}
                <br />
                {a.city}, {a.state} {a.postalCode}
                <br />
                {a.country}
                <br />
                <span className="text-ink-500">{a.phone}</span>
              </address>

              {a.deliveryNote && (
                <p className="mt-2 rounded bg-ink-50 px-2.5 py-1.5 text-xs text-ink-600">{a.deliveryNote}</p>
              )}

              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-ink-200 pt-3 text-sm">
                <button onClick={() => setEditing(a)} className="flex items-center gap-1 text-link hover:underline">
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                {!a.defaultAddress && (
                  <button onClick={() => makeDefault(a)} className="flex items-center gap-1 text-link hover:underline">
                    <Star className="h-3.5 w-3.5" /> Set as default
                  </button>
                )}
                <button
                  onClick={() => setDeleting(a)}
                  className="flex items-center gap-1 text-danger-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit address' : 'Add a new address'}
        wide
      >
        {editing !== null && (
          <AddressForm
            address={editing.id ? editing : null}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
              toast.success('Address saved');
            }}
          />
        )}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this address?"
        footer={
          <>
            <button onClick={() => setDeleting(null)} className="btn-outline">
              Keep it
            </button>
            <button onClick={remove} disabled={busy} className="btn-danger">
              {busy ? 'Deleting…' : 'Delete address'}
            </button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          This removes the address from your book. Orders already placed keep the address they were
          shipped to.
        </p>
      </Modal>
    </div>
  );
}
