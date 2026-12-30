import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

/** Tracks which products are wishlisted so the heart is correct everywhere. */
export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);

  const reload = useCallback(() => {
    if (!user) {
      setItems([]);
      return Promise.resolve([]);
    }
    return api('/wishlist')
      .then((list) => {
        setItems(list);
        return list;
      })
      .catch(() => []);
  }, [user]);

  useEffect(() => {
    reload();
  }, [reload]);

  const ids = useMemo(() => new Set(items.map((p) => p.id)), [items]);

  const toggle = useCallback(
    async (productId) => {
      const saved = ids.has(productId);
      await api(`/wishlist/${productId}`, { method: saved ? 'DELETE' : 'POST' });
      await reload();
      return !saved;
    },
    [ids, reload]
  );

  const value = useMemo(
    () => ({ items, ids, has: (id) => ids.has(id), toggle, reload, count: items.length }),
    [items, ids, toggle, reload]
  );
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
