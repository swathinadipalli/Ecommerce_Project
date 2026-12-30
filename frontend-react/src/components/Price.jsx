import { money } from '../lib/api';

/** Price with the old price and the saving, shown the same way everywhere. */
export default function Price({ value, oldPrice, discountPercent, size = 'md' }) {
  const sizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-3xl',
  };
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`tabular font-bold text-ink-900 ${sizes[size]}`}>{money(value)}</span>
      {discountPercent ? (
        <>
          <span className="tabular text-sm text-ink-500 line-through">{money(oldPrice)}</span>
          <span className="text-sm font-semibold text-success-700">-{discountPercent}%</span>
        </>
      ) : null}
    </div>
  );
}
