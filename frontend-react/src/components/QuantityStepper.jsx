import { Minus, Plus } from 'lucide-react';

export default function QuantityStepper({ value, onChange, max = 20, disabled = false, size = 'md' }) {
  const pad = size === 'sm' ? 'p-1.5' : 'p-2';
  return (
    <div className="inline-flex items-center rounded-md border border-ink-300 bg-white">
      <button
        type="button"
        className={`${pad} text-ink-600 hover:bg-ink-100 disabled:opacity-40`}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= 1}
        aria-label="Decrease quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="tabular w-9 text-center text-sm font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${pad} text-ink-600 hover:bg-ink-100 disabled:opacity-40`}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
