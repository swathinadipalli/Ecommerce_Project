const STYLES = {
  PLACED: 'bg-ink-100 text-ink-700',
  PROCESSING: 'bg-accent-50 text-accent-700',
  SHIPPED: 'bg-sky-100 text-sky-800',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-success-50 text-success-700',
  CANCELLED: 'bg-danger-50 text-danger-700',
};

export const statusLabel = (s) =>
  s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ');

export default function StatusBadge({ status }) {
  return (
    <span className={`chip ${STYLES[status] || 'bg-ink-100 text-ink-700'}`}>{statusLabel(status)}</span>
  );
}
