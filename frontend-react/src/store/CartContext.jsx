import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  shippingFee: 0,
  tax: 0,
  total: 0,
  amountToFreeShipping: 0,
  freeShipping: false,
  savedForLater: [],
};

/**
 * The cart lives on the server so it survives devices. Every mutation returns
 * the whole cart, which keeps totals and the header badge in step.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);

  // Which user's cart the state currently holds. Until this matches the signed-in
  // user the cart is still loading, so pages show a spinner rather than a false
  // "your basket is empty" on the first frame after signing in.
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (!user) {
      setCart(EMPTY);
      setLoadedFor(null);
      return;
    }
    let active = true;
    api('/cart')
      .then((data) => {
        if (active) setCart(data);
      })
      .catch(() => {
        if (active) setCart(EMPTY);
      })
      .finally(() => {
        if (active) setLoadedFor(user.id);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const loading = Boolean(user) && loadedFor !== user.id;

  const add = useCallback(
    async (productId, quantity = 1) =>
      setCart(await api('/cart', { method: 'POST', body: { productId, quantity } })),
    []
  );
  const setQuantity = useCallback(
    async (productId, quantity) =>
      setCart(await api('/cart/' + productId, { method: 'PATCH', body: { quantity } })),
    []
  );
  const remove = useCallback(
    async (productId) => setCart(await api('/cart/' + productId, { method: 'DELETE' })),
    []
  );
  const saveForLater = useCallback(
    async (productId) => setCart(await api('/cart/' + productId + '/save-for-later', { method: 'POST' })),
    []
  );
  const moveToCart = useCallback(
    async (productId) => setCart(await api('/cart/saved/' + productId + '/move-to-cart', { method: 'POST' })),
    []
  );
  const removeSaved = useCallback(
    async (productId) => setCart(await api('/cart/saved/' + productId, { method: 'DELETE' })),
    []
  );
  const clear = useCallback(() => setCart(EMPTY), []);

  const value = useMemo(
    () => ({ cart, loading, add, setQuantity, remove, saveForLater, moveToCart, removeSaved, clear }),
    [cart, loading, add, setQuantity, remove, saveForLater, moveToCart, removeSaved, clear]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
