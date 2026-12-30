import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import Stars from '../components/Stars';
import Breadcrumbs from '../components/Breadcrumbs';
import { EmptyState, ErrorState, SkeletonGrid } from '../components/Feedback';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'rating', label: 'Customer rating' },
  { value: 'popular', label: 'Most reviewed' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

const PAGE_SIZE = 12;

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const brand = params.get('brand') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const minRating = params.get('minRating') || '';
  const inStock = params.get('inStock') === 'true';
  const deals = params.get('deals') === 'true';
  const sort = params.get('sort') || 'featured';
  const rawPage = Number(params.get('page'));
  const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 0;

  const categories = useAsync(() => api('/products/categories', { auth: false }), []);
  const brands = useAsync(
    () => api('/products/brands' + (category ? '?category=' + encodeURIComponent(category) : ''), { auth: false }),
    [category]
  );

  const results = useAsync(() => {
    const qs = new URLSearchParams({ sort, page: String(page), size: String(PAGE_SIZE) });
    if (q) qs.set('q', q);
    if (category) qs.set('category', category);
    if (brand) qs.set('brand', brand);
    if (minPrice) qs.set('minPrice', minPrice);
    if (maxPrice) qs.set('maxPrice', maxPrice);
    if (minRating) qs.set('minRating', minRating);
    if (inStock) qs.set('inStock', 'true');
    if (deals) qs.set('deals', 'true');
    return api('/products?' + qs.toString(), { auth: false });
  }, [q, category, brand, minPrice, maxPrice, minRating, inStock, deals, sort, page]);

  // Any filter change resets to the first page; paging keeps the filters.
  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => {
      if (v === '' || v === null || v === false) next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const clearAll = () => setParams(q ? { q } : {});

  const activeChips = [
    category && { key: 'category', label: category },
    brand && { key: 'brand', label: brand },
    minPrice && { key: 'minPrice', label: 'From $' + minPrice },
    maxPrice && { key: 'maxPrice', label: 'Up to $' + maxPrice },
    minRating && { key: 'minRating', label: minRating + ' stars & up' },
    inStock && { key: 'inStock', label: 'In stock only' },
    deals && { key: 'deals', label: 'On offer' },
  ].filter(Boolean);

  const heading = q ? 'Results for "' + q + '"' : category || (deals ? "Today's deals" : 'All products');

  const filterPanel = (
    <div className="space-y-6">
      <FilterGroup title="Category">
        <OptionButton active={!category} onClick={() => update({ category: '', brand: '' })}>
          All categories
        </OptionButton>
        {(categories.data || []).map((c) => (
          <OptionButton key={c} active={category === c} onClick={() => update({ category: c, brand: '' })}>
            {c}
          </OptionButton>
        ))}
      </FilterGroup>

      {(brands.data || []).length > 1 && (
        <FilterGroup title="Brand">
          <OptionButton active={!brand} onClick={() => update({ brand: '' })}>
            All brands
          </OptionButton>
          {brands.data.map((b) => (
            <OptionButton key={b} active={brand === b} onClick={() => update({ brand: b })}>
              {b}
            </OptionButton>
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Price">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            update({ minPrice: f.get('min') || '', maxPrice: f.get('max') || '' });
          }}
        >
          <input
            name="min"
            type="number"
            min="0"
            placeholder="Min"
            defaultValue={minPrice}
            key={'min-' + minPrice}
            className="field !px-2 !py-1.5 text-sm"
            aria-label="Minimum price"
          />
          <span className="text-ink-400">–</span>
          <input
            name="max"
            type="number"
            min="0"
            placeholder="Max"
            defaultValue={maxPrice}
            key={'max-' + maxPrice}
            className="field !px-2 !py-1.5 text-sm"
            aria-label="Maximum price"
          />
          <button type="submit" className="btn-outline !px-3 !py-1.5 text-sm">
            Go
          </button>
        </form>
      </FilterGroup>

      <FilterGroup title="Customer rating">
        {[4, 3, 2].map((r) => (
          <OptionButton
            key={r}
            active={minRating === String(r)}
            onClick={() => update({ minRating: minRating === String(r) ? '' : r })}
          >
            <span className="flex items-center gap-1.5">
              <Stars value={r} /> &amp; up
            </span>
          </OptionButton>
        ))}
      </FilterGroup>

      <FilterGroup title="Availability">
        <label className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
            className="h-4 w-4 accent-ink-900"
          />
          In stock only
        </label>
        <label className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={deals}
            onChange={(e) => update({ deals: e.target.checked })}
            className="h-4 w-4 accent-ink-900"
          />
          On offer
        </label>
      </FilterGroup>

      {activeChips.length > 0 && (
        <button onClick={clearAll} className="btn-outline w-full text-sm">
          <X className="h-4 w-4" /> Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div>
      <Breadcrumbs
        trail={[{ label: 'Home', to: '/' }, { label: 'Shop', to: '/products' }, { label: heading }]}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-900">{heading}</h1>
          <p className="text-sm text-ink-600">
            {results.loading
              ? 'Searching…'
              : results.data
                ? results.data.totalElements.toLocaleString() +
                  (results.data.totalElements === 1 ? ' result' : ' results')
                : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setFiltersOpen(true)} className="btn-outline lg:hidden">
            <SlidersHorizontal className="h-4 w-4" />
            Filters{activeChips.length > 0 ? ' (' + activeChips.length + ')' : ''}
          </button>
          <label htmlFor="sort" className="hidden text-sm text-ink-600 sm:block">
            Sort by
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => update({ sort: e.target.value })}
            className="field !w-auto !py-2 text-sm"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              onClick={() => update({ [chip.key]: '' })}
              className="chip border border-ink-300 bg-white text-ink-700 hover:border-ink-400"
            >
              {chip.label} <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block">
          <div className="panel sticky top-32 p-4">{filterPanel}</div>
        </aside>

        {filtersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-ink-900/50" onClick={() => setFiltersOpen(false)} />
            <div className="absolute right-0 top-0 h-full w-80 max-w-[88%] overflow-y-auto bg-white p-5">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-semibold">Filters</h2>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterPanel}
              <button onClick={() => setFiltersOpen(false)} className="btn-primary mt-6 w-full">
                Show results
              </button>
            </div>
          </div>
        )}

        <section>
          {results.error && <ErrorState error={results.error} onRetry={results.reload} />}
          {results.loading && <SkeletonGrid count={PAGE_SIZE} />}
          {!results.loading && results.data && results.data.content.length === 0 && (
            <EmptyState
              title="No products matched"
              text="Try removing a filter or searching for something broader."
              action={{ to: '/products', label: 'Browse everything' }}
            />
          )}
          {!results.loading && results.data && results.data.content.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 2xl:grid-cols-4">
                {results.data.content.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={results.data.totalPages}
                onChange={(p) => update({ page: p })}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }) {
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-500">{title}</h3>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function OptionButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={
        'block w-full rounded px-2 py-1.5 text-left text-sm transition ' +
        (active ? 'bg-ink-900 font-semibold text-white' : 'text-ink-700 hover:bg-ink-100')
      }
    >
      {children}
    </button>
  );
}
