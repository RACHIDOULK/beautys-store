"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface CartItem {
  id: number;
  brand: string;
  name: string;
  price: number;
  image_url: string;
  category: string | null;
  is_bestseller: boolean;
  formatId?: string;
  formatLabel?: string;
  routineOwnerId?: number;
  routineIndex?: number;
  routineBundleSize?: number;
  routineDiscountPercent?: number;
  quantity: number;
}

export type CartProduct = Omit<CartItem, "quantity">;

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: CartProduct) => void;
  removeFromCart: (id: number, formatId?: string, routineOwnerId?: number, routineIndex?: number) => void;
  updateQuantity: (id: number, quantity: number, formatId?: string, routineOwnerId?: number, routineIndex?: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
  routineDiscount: number;
};

const STORAGE_KEY = "beautys_ma_cart_v1";
const EMPTY_CART: CartItem[] = [];
const listeners = new Set<() => void>();
let cartSnapshot = EMPTY_CART;
let initialized = false;

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }

  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "number" &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    typeof item.brand === "string" &&
    typeof item.name === "string" &&
    typeof item.price === "number" &&
    Number.isFinite(item.price) &&
    item.price > 0 &&
    typeof item.image_url === "string" &&
    (item.category === null || typeof item.category === "string") &&
    typeof item.is_bestseller === "boolean" &&
    (item.formatId === undefined || typeof item.formatId === "string") &&
    (item.formatLabel === undefined || typeof item.formatLabel === "string") &&
    ((item.routineOwnerId === undefined && item.routineIndex === undefined) ||
      (typeof item.routineOwnerId === "number" && Number.isSafeInteger(item.routineOwnerId) && item.routineOwnerId > 0 &&
        typeof item.routineIndex === "number" && Number.isSafeInteger(item.routineIndex) && item.routineIndex >= 0)) &&
    (item.routineBundleSize === undefined || (typeof item.routineBundleSize === "number" && Number.isSafeInteger(item.routineBundleSize) && item.routineBundleSize >= 2)) &&
    (item.routineDiscountPercent === undefined || (typeof item.routineDiscountPercent === "number" && Number.isFinite(item.routineDiscountPercent) && item.routineDiscountPercent >= 0 && item.routineDiscountPercent <= 90)) &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= 99
  );
}

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;

  let saved: string | null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not read the saved cart:", error);
    return EMPTY_CART;
  }

  if (saved === null) return EMPTY_CART;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error("Saved cart data is not an array.");
    }
    return parsed.filter(isCartItem);
  } catch (error) {
    console.error("Could not parse the saved cart:", error);
    return EMPTY_CART;
  }
}

function getCartSnapshot() {
  if (typeof window !== "undefined" && !initialized) {
    cartSnapshot = readStoredCart();
    initialized = true;
  }
  return cartSnapshot;
}

function getServerCartSnapshot() {
  return EMPTY_CART;
}

function notifySubscribers() {
  for (const listener of listeners) {
    listener();
  }
}

function handleStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  cartSnapshot = readStoredCart();
  initialized = true;
  notifySubscribers();
}

function subscribeToCart(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function updateCart(update: (current: CartItem[]) => CartItem[]) {
  const nextCart = update(getCartSnapshot());
  cartSnapshot = nextCart;
  initialized = true;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart));
  } catch (error) {
    console.error("Could not save the cart:", error);
  }

  notifySubscribers();
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot,
  );

  const addToCart = useCallback((product: CartProduct) => {
    updateCart((current) => {
      const existing = current.find((item) =>
        item.id === product.id && item.formatId === product.formatId &&
        item.routineOwnerId === product.routineOwnerId && item.routineIndex === product.routineIndex,
      );
      if (existing) {
        return current.map((item) =>
          item.id === product.id && item.formatId === product.formatId &&
          item.routineOwnerId === product.routineOwnerId && item.routineIndex === product.routineIndex
            ? { ...item, quantity: Math.min(99, item.quantity + 1) }
            : item,
        );
      }
      return [...current, { ...product, quantity: 1 }];
    });
  }, []);

  const removeFromCart = useCallback((id: number, formatId?: string, routineOwnerId?: number, routineIndex?: number) => {
    updateCart((current) => current.filter((item) =>
      item.id !== id || item.formatId !== formatId || item.routineOwnerId !== routineOwnerId || item.routineIndex !== routineIndex,
    ));
  }, []);

  const updateQuantity = useCallback((id: number, quantity: number, formatId?: string, routineOwnerId?: number, routineIndex?: number) => {
    if (!Number.isInteger(quantity)) return;
    if (quantity <= 0) {
      removeFromCart(id, formatId, routineOwnerId, routineIndex);
      return;
    }

    updateCart((current) =>
      current.map((item) =>
        item.id === id && item.formatId === formatId && item.routineOwnerId === routineOwnerId && item.routineIndex === routineIndex
          ? { ...item, quantity: Math.min(99, quantity) }
          : item,
      ),
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    updateCart(() => EMPTY_CART);
  }, []);

  const routineDiscount = useMemo(() => {
    const groups = new Map<string, CartItem[]>();
    for (const item of cart) {
      if (item.routineOwnerId === undefined || item.routineIndex === undefined) continue;
      const key = `${item.routineOwnerId}:${item.routineIndex}`;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    let totalDiscount = 0;
    for (const items of groups.values()) {
      const requiredCount = items[0]?.routineBundleSize;
      if (!requiredCount || items.length !== requiredCount) continue;
      const bundleQuantity = Math.min(...items.map((item) => item.quantity));
      const discountPercent = items[0]?.routineDiscountPercent ?? 0;
      totalDiscount += items.reduce((sum, item) => sum + item.price * bundleQuantity, 0) * discountPercent / 100;
    }
    return Number(totalDiscount.toFixed(2));
  }, [cart]);

  const value = useMemo(
    () => ({
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      cartCount: cart.reduce((total, item) => total + item.quantity, 0),
      cartTotal: cart.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
      routineDiscount,
    }),
    [addToCart, cart, clearCart, removeFromCart, routineDiscount, updateQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used within CartProvider");
  return context;
}
