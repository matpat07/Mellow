'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'mellow_cart';
const CartContext = createContext(null);

function readStoredItems() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const items = JSON.parse(stored);
    if (
      !Array.isArray(items)
      || items.some((item) => !item || typeof item !== 'object' || item.id === undefined || item.id === null)
    ) {
      throw new TypeError('Stored cart must be an array of items with ids.');
    }

    return items;
  } catch (error) {
    console.error('Unable to read the saved Mellow cart.', error);
    return [];
  }
}

export default function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredItems());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to save the Mellow cart.', error);
    }
  }, [items, isHydrated]);

  const addItem = useCallback((item) => {
    if (!item || item.id === undefined || item.id === null) {
      throw new TypeError('A cart item must have an id.');
    }

    const qty = Number.isFinite(item.qty) && item.qty > 0 ? item.qty : 1;
    setItems((currentItems) => {
      const existing = currentItems.find((currentItem) => currentItem.id === item.id);
      if (existing) {
        return currentItems.map((currentItem) => (
          currentItem.id === item.id
            ? { ...currentItem, qty: (Number(existing.qty) || 0) + qty }
            : currentItem
        ));
      }

      return [...currentItems, { ...item, qty }];
    });
  }, []);

  const updateQty = useCallback((id, qty) => {
    if (!Number.isFinite(qty)) {
      throw new TypeError('Cart quantity must be a finite number.');
    }

    setItems((currentItems) => (
      qty <= 0
        ? currentItems.filter((item) => item.id !== id)
        : currentItems.map((item) => (item.id === id ? { ...item, qty } : item))
    ));
  }, []);

  const updateNotes = useCallback((id, notes) => {
    setItems((currentItems) => currentItems.map((item) => (
      item.id === id ? { ...item, notes } : item
    )));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const getTotal = useCallback(() => items.reduce(
    (total, item) => total + (Number(item.price) || 0) * (Number(item.qty) || 0),
    0,
  ), [items]);
  const getItemCount = useCallback(() => items.reduce(
    (count, item) => count + (Number(item.qty) || 0),
    0,
  ), [items]);

  const value = useMemo(() => ({
    items,
    addItem,
    updateQty,
    updateNotes,
    clearCart,
    getTotal,
    getItemCount,
  }), [items, addItem, updateQty, updateNotes, clearCart, getTotal, getItemCount]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider.');
  }
  return context;
}
