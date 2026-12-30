import { Star } from 'lucide-react';

/** Read-only star row that supports half values, e.g. 4.3. */
export default function Stars({ value = 0, size = 14, className = '' }) {
  const pct = Math.max(0, Math.min(100, (Number(value) / 5) * 100));
  return (
    <span
      className={`relative inline-flex shrink-0 ${className}`}
      role="img"
      aria-label={`${Number(value).toFixed(1)} out of 5 stars`}
    >
      <span className="flex gap-[1px] text-ink-300">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} style={{ width: size, height: size }} className="fill-current" />
        ))}
      </span>
      <span className="absolute inset-0 overflow-hidden text-star" style={{ width: `${pct}%` }}>
        <span className="flex gap-[1px]">
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} style={{ width: size, height: size }} className="shrink-0 fill-current" />
          ))}
        </span>
      </span>
    </span>
  );
}

/** Interactive version used in the review form. */
export function StarPicker({ value, onChange, size = 28 }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className="rounded transition hover:scale-110"
        >
          <Star
            style={{ width: size, height: size }}
            className={n <= value ? 'fill-star text-star' : 'fill-ink-200 text-ink-200'}
          />
        </button>
      ))}
    </div>
  );
}
