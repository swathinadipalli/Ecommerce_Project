import { Link } from 'react-router-dom';
import { AlertCircle, Loader2, PackageSearch, RefreshCw } from 'lucide-react';

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-500">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label}
    </div>
  );
}

/** Shown when a request fails, with a way to try again. */
export function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-12 text-center">
      <AlertCircle className="h-8 w-8 text-danger-500" />
      <div>
        <h3 className="font-semibold text-ink-900">{title}</h3>
        <p className="mt-1 text-sm text-ink-600">{error?.message || 'Please try again.'}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline">
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, text, action, icon: Icon = PackageSearch }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <Icon className="h-9 w-9 text-ink-400" />
      <div>
        <h3 className="font-semibold text-ink-900">{title}</h3>
        {text && <p className="mt-1 max-w-sm text-sm text-ink-600">{text}</p>}
      </div>
      {action && (
        <Link to={action.to} className="btn-primary mt-1">
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="panel overflow-hidden">
      <div className="shimmer aspect-square w-full" />
      <div className="space-y-2 p-3">
        <div className="shimmer h-3 w-1/3 rounded" />
        <div className="shimmer h-4 w-full rounded" />
        <div className="shimmer h-4 w-2/3 rounded" />
        <div className="shimmer h-5 w-1/2 rounded" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
