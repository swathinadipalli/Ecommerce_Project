import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** trail: [{ label, to? }] — the last entry is the current page. */
export default function Breadcrumbs({ trail }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-ink-500">
      {trail.map((item, i) => (
        <Fragment key={`${item.label}-${i}`}>
          {i > 0 && <ChevronRight className="h-3 w-3 text-ink-400" />}
          {item.to && i < trail.length - 1 ? (
            <Link to={item.to} className="link">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-ink-700">{item.label}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
