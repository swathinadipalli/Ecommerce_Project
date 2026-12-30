import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import ProductCard from '../components/ProductCard';
import { ErrorState, SkeletonGrid } from '../components/Feedback';
import Price from '../components/Price';
import Stars from '../components/Stars';

export default function Home() {
  const { data, error, loading, reload } = useAsync(
    () =>
      Promise.all([
        api('/products?size=48', { auth: false }),
        api('/products?sort=rating&size=8', { auth: false }),
        api('/products?deals=true&sort=newest&size=10', { auth: false }),
        api('/products?sort=newest&size=8', { auth: false }),
      ]),
    []
  );

  const [all, topRated, deals, newest] = data || [];

  // Build the category tiles from the catalogue itself so they can never go stale.
  // Declared before any early return: hooks must run on every render.
  const categories = useMemo(() => {
    if (!all) return [];
    const map = new Map();
    for (const p of all.content) {
      if (!map.has(p.category)) map.set(p.category, []);
      map.get(p.category).push(p);
    }
    return [...map.entries()].map(([name, items]) => ({
      name,
      count: items.length,
      images: items.slice(0, 4).map((p) => p.imageUrl),
    }));
  }, [all]);

  const hero = deals?.content?.[0] || topRated?.content?.[0];

  if (error) return <ErrorState error={error} onRetry={reload} title="Could not load the shop" />;

  return (
    <div className="space-y-10">
      <Hero product={hero} loading={loading} />

      <section>
        <SectionHeading title="Shop by category" />
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="shimmer h-56 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.name}
                to={`/products?category=${encodeURIComponent(c.name)}`}
                className="panel group flex flex-col p-4 transition hover:shadow-pop"
              >
                <h3 className="font-semibold text-ink-900">{c.name}</h3>
                <p className="mb-3 text-xs text-ink-500">{c.count} items</p>
                <div className="grid flex-1 grid-cols-2 gap-1.5">
                  {c.images.map((src) => (
                    <div key={src} className="aspect-square overflow-hidden rounded bg-white">
                      <img src={src} alt="" loading="lazy" className="h-full w-full object-contain p-1" />
                    </div>
                  ))}
                </div>
                <span className="mt-3 text-sm font-semibold text-link group-hover:underline">
                  Shop {c.name}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <ProductRow
        title="Today's deals"
        subtitle="Reduced while stocks last"
        to="/products?deals=true"
        products={deals?.content}
        loading={loading}
      />

      <section>
        <SectionHeading title="Top rated" subtitle="Highest rated by our customers" to="/products?sort=rating" />
        {loading ? <SkeletonGrid count={8} /> : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
            {topRated.content.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      <ProductRow
        title="New arrivals"
        subtitle="Just added to the shop"
        to="/products?sort=newest"
        products={newest?.content}
        loading={loading}
      />
    </div>
  );
}

function Hero({ product, loading }) {
  return (
    <section className="overflow-hidden rounded-lg border border-ink-200 bg-white">
      <div className="grid lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-center bg-ink-900 px-6 py-10 text-white sm:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-400">ShopHub</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Everyday essentials,<br />delivered without the fuss.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-300">
            Electronics, home, fashion and books. Honest prices, verified customer reviews and
            order tracking from the moment you check out.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/products" className="btn-primary">Browse the shop</Link>
            <Link to="/products?deals=true" className="btn-outline !border-white/25 !bg-transparent !text-white hover:!bg-white/10">
              See today's deals
            </Link>
          </div>
          <ul className="mt-8 grid gap-3 text-sm sm:grid-cols-3">
            {[
              { icon: Truck, text: 'Free delivery over $50' },
              { icon: RotateCcw, text: '30-day returns' },
              { icon: ShieldCheck, text: 'Secure checkout' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2 text-ink-300">
                <Icon className="h-4 w-4 shrink-0 text-accent-400" />
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Featured item, pulled from the live catalogue rather than a stock banner. */}
        <div className="flex items-center justify-center bg-ink-100 p-6">
          {loading || !product ? (
            <div className="shimmer h-64 w-full rounded" />
          ) : (
            <Link to={`/products/${product.id}`} className="group w-full max-w-sm">
              <div className="aspect-square overflow-hidden rounded-lg bg-white p-6">
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="mt-4">
                {product.badge && <span className="chip bg-ink-900 text-white">{product.badge}</span>}
                <h2 className="mt-2 font-semibold text-ink-900 group-hover:underline">{product.title}</h2>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-600">
                  <Stars value={product.avgRating} />
                  <span className="tabular">{Number(product.avgRating).toFixed(1)}</span>
                  <span className="text-ink-400">({product.ratingCount.toLocaleString()})</span>
                </div>
                <div className="mt-2">
                  <Price
                    value={product.price}
                    oldPrice={product.oldPrice}
                    discountPercent={product.discountPercent}
                  />
                </div>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ title, subtitle, to }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink-900">{title}</h2>
        {subtitle && <p className="text-sm text-ink-600">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="text-sm font-semibold text-link hover:underline">
          See all
        </Link>
      )}
    </div>
  );
}

/** Horizontally scrolling row with arrow controls on wider screens. */
function ProductRow({ title, subtitle, to, products, loading }) {
  const scroller = useRef(null);
  const [canScroll, setCanScroll] = useState({ left: false, right: false });

  const update = () => {
    const el = scroller.current;
    if (!el) return;
    setCanScroll({
      left: el.scrollLeft > 8,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8,
    });
  };

  useEffect(() => {
    update();
  }, [products]);

  const scrollBy = (dir) => {
    scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.85, behavior: 'smooth' });
  };

  if (!loading && (!products || products.length === 0)) return null;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink-900">{title}</h2>
          {subtitle && <p className="text-sm text-ink-600">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {to && (
            <Link to={to} className="text-sm font-semibold text-link hover:underline">
              See all
            </Link>
          )}
          <div className="hidden gap-1 sm:flex">
            <button
              onClick={() => scrollBy(-1)}
              disabled={!canScroll.left}
              className="btn-outline !px-2 !py-1.5 disabled:opacity-30"
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              disabled={!canScroll.right}
              className="btn-outline !px-2 !py-1.5 disabled:opacity-30"
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div
          ref={scroller}
          onScroll={update}
          className="scroll-thin -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2"
        >
          {products.map((p) => (
            <div key={p.id} className="w-44 shrink-0 snap-start sm:w-52">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
