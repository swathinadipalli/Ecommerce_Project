import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown, Heart, LayoutDashboard, LogOut, MapPin, Menu, Package,
  Search, ShoppingCart, User, X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../store/AuthContext';
import { useCart } from '../store/CartContext';
import { useWishlist } from '../store/WishlistContext';

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [query, setQuery] = useState(params.get('q') || '');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [categories, setCategories] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [defaultAddress, setDefaultAddress] = useState(null);

  const searchRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    api('/products/categories', { auth: false }).then(setCategories).catch(() => {});
  }, []);

  // Show where we would deliver, straight from the saved address book.
  useEffect(() => {
    if (!user) {
      setDefaultAddress(null);
      return;
    }
    api('/addresses')
      .then((list) => setDefaultAddress(list.find((a) => a.defaultAddress) || null))
      .catch(() => {});
  }, [user]);

  // Live product suggestions, debounced so we don't query on every keystroke.
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      api(`/products?q=${encodeURIComponent(term)}&size=6`, { auth: false })
        .then((page) => setSuggestions(page.content))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  // Close the popovers when focus moves elsewhere.
  useEffect(() => {
    const onClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
      if (accountRef.current && !accountRef.current.contains(e.target)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    navigate(query.trim() ? `/products?q=${encodeURIComponent(query.trim())}` : '/products');
  };

  const signOut = () => {
    logout();
    setAccountOpen(false);
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40">
      {/* Primary bar */}
      <div className="bg-ink-900 text-white">
        <div className="mx-auto flex max-w-shell items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-4">
          <button
            className="rounded p-2 hover:bg-white/10 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="flex shrink-0 items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded bg-accent-500 font-extrabold text-ink-900">
              S
            </span>
            <span className="hidden text-lg font-bold tracking-tight sm:block">ShopHub</span>
          </Link>

          {/* Deliver-to */}
          <Link
            to={user ? '/account/addresses' : '/login'}
            className="hidden items-center gap-1.5 rounded px-2 py-1.5 text-xs hover:bg-white/10 md:flex"
          >
            <MapPin className="h-4 w-4 shrink-0 text-ink-300" />
            <span className="leading-tight">
              <span className="block text-ink-300">Deliver to</span>
              <span className="block max-w-[11rem] truncate font-semibold">
                {defaultAddress ? `${defaultAddress.city} ${defaultAddress.postalCode}` : 'Select address'}
              </span>
            </span>
          </Link>

          {/* Search */}
          <div ref={searchRef} className="relative min-w-0 flex-1">
            <form onSubmit={submitSearch} className="flex">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Search products, brands and categories"
                aria-label="Search products"
                className="w-full rounded-l-md border-0 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-accent-500"
              />
              <button
                type="submit"
                className="rounded-r-md bg-accent-500 px-3.5 text-ink-900 hover:bg-accent-400"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-ink-200 bg-white py-1 shadow-pop">
                {suggestions.map((s) => (
                  <li key={s.id}>
                    <Link
                      to={`/products/${s.id}`}
                      onClick={() => setShowSuggestions(false)}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-ink-50"
                    >
                      <img src={s.imageUrl} alt="" className="h-9 w-9 shrink-0 object-contain" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-ink-900">{s.title}</span>
                        <span className="block text-xs text-ink-500">{s.category}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Account */}
          <div ref={accountRef} className="relative hidden lg:block">
            <button
              onClick={() => (user ? setAccountOpen((v) => !v) : navigate('/login'))}
              className="flex items-center gap-1 rounded px-2 py-1.5 text-xs hover:bg-white/10"
              aria-expanded={accountOpen}
            >
              <span className="leading-tight text-left">
                <span className="block text-ink-300">{user ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, sign in'}</span>
                <span className="block font-semibold">Account &amp; orders</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {accountOpen && user && (
              <div className="absolute right-0 top-full mt-1 w-56 overflow-hidden rounded-md border border-ink-200 bg-white py-1 text-ink-800 shadow-pop">
                <MenuLink to="/account" icon={User} onClick={() => setAccountOpen(false)}>Your account</MenuLink>
                <MenuLink to="/orders" icon={Package} onClick={() => setAccountOpen(false)}>Your orders</MenuLink>
                <MenuLink to="/wishlist" icon={Heart} onClick={() => setAccountOpen(false)}>Wishlist</MenuLink>
                {isAdmin && (
                  <MenuLink to="/admin" icon={LayoutDashboard} onClick={() => setAccountOpen(false)}>
                    Admin dashboard
                  </MenuLink>
                )}
                <button
                  onClick={signOut}
                  className="flex w-full items-center gap-2 border-t border-ink-100 px-3 py-2 text-sm hover:bg-ink-50"
                >
                  <LogOut className="h-4 w-4 text-ink-500" /> Sign out
                </button>
              </div>
            )}
          </div>

          <Link to="/wishlist" className="relative hidden rounded p-2 hover:bg-white/10 sm:block" aria-label="Wishlist">
            <Heart className="h-5 w-5" />
            {wishlist.count > 0 && <Badge>{wishlist.count}</Badge>}
          </Link>

          <Link to="/cart" className="relative flex items-center gap-1.5 rounded p-2 hover:bg-white/10">
            <span className="relative">
              <ShoppingCart className="h-5 w-5" />
              {cart.itemCount > 0 && <Badge>{cart.itemCount}</Badge>}
            </span>
            <span className="hidden text-sm font-semibold lg:block">Basket</span>
          </Link>
        </div>
      </div>

      {/* Category bar */}
      <div className="border-b border-ink-200 bg-ink-800 text-white">
        <div className="mx-auto flex max-w-shell items-center gap-1 overflow-x-auto px-3 py-1.5 text-sm sm:px-4">
          <NavLink to="/products" end className={navClass}>All</NavLink>
          {categories.map((c) => (
            <NavLink key={c} to={`/products?category=${encodeURIComponent(c)}`} className={navClass}>
              {c}
            </NavLink>
          ))}
          <NavLink to="/products?deals=true" className={navClass}>Today's deals</NavLink>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/50" onClick={() => setMenuOpen(false)} />
          <nav className="relative h-full w-72 max-w-[85%] overflow-y-auto bg-white">
            <div className="flex items-center justify-between bg-ink-900 px-4 py-3 text-white">
              <span className="font-semibold">{user ? `Hello, ${user.name.split(' ')[0]}` : 'Welcome'}</span>
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-ink-200 py-2">
              <p className="px-4 py-1 text-2xs font-bold uppercase tracking-wide text-ink-500">Shop by category</p>
              {categories.map((c) => (
                <Link
                  key={c}
                  to={`/products?category=${encodeURIComponent(c)}`}
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 text-sm hover:bg-ink-50"
                >
                  {c}
                </Link>
              ))}
            </div>
            <div className="py-2">
              <p className="px-4 py-1 text-2xs font-bold uppercase tracking-wide text-ink-500">Your account</p>
              {user ? (
                <>
                  <Link to="/account" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Your account</Link>
                  <Link to="/orders" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Your orders</Link>
                  <Link to="/wishlist" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Wishlist</Link>
                  <Link to="/account/addresses" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Addresses</Link>
                  {isAdmin && <Link to="/admin" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Admin dashboard</Link>}
                  <button onClick={signOut} className="block w-full px-4 py-2 text-left text-sm hover:bg-ink-50">Sign out</button>
                </>
              ) : (
                <Link to="/login" onClick={() => setMenuOpen(false)} className="block px-4 py-2 text-sm hover:bg-ink-50">Sign in</Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

const navClass = ({ isActive }) =>
  `shrink-0 whitespace-nowrap rounded px-2.5 py-1.5 transition ${
    isActive ? 'bg-white/15 font-semibold' : 'hover:bg-white/10'
  }`;

function Badge({ children }) {
  return (
    <span className="tabular absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-2xs font-bold text-ink-900">
      {children}
    </span>
  );
}

function MenuLink({ to, icon: Icon, children, onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-ink-50">
      <Icon className="h-4 w-4 text-ink-500" /> {children}
    </Link>
  );
}
