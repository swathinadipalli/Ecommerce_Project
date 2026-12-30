import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Numbered pager that keeps the current page in a window of five. */
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const start = Math.max(0, Math.min(page - 2, totalPages - 5));
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i);

  const go = (p) => {
    onChange(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav className="mt-8 flex items-center justify-center gap-1" aria-label="Pagination">
      <button className="btn-outline !px-2.5 !py-2" disabled={page <= 0} onClick={() => go(page - 1)}>
        <ChevronLeft className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">Previous</span>
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => go(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`tabular h-9 min-w-9 rounded-md px-2.5 text-sm font-semibold transition ${
            p === page ? 'bg-ink-900 text-white' : 'border border-ink-300 bg-white text-ink-700 hover:bg-ink-100'
          }`}
        >
          {p + 1}
        </button>
      ))}
      <button
        className="btn-outline !px-2.5 !py-2"
        disabled={page >= totalPages - 1}
        onClick={() => go(page + 1)}
      >
        <span className="sr-only sm:not-sr-only">Next</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
