"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { CartItemDTO, CartSummary } from "@/lib/cart";
import type { StoreProduct } from "@/lib/products";
import { BUSINESS_INFO } from "@/lib/businessInfo";
import { useAuth } from "./AuthProvider";

const GUEST_CART_STORAGE_KEY = "pawthentic_cart_v1";
const FREE_SHIPPING_THRESHOLD_INR = BUSINESS_INFO.freeShippingThresholdInr;
const STANDARD_SHIPPING_FEE_INR = BUSINESS_INFO.shippingFeeInr;
const MAX_QTY_PER_ITEM = 10;

interface GuestCartEntry {
  productId: string;
  quantity: number;
}

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotalInr: 0,
  mrpTotalInr: 0,
  savingsInr: 0,
  shippingInr: 0,
  totalInr: 0,
  freeShippingRemainingInr: FREE_SHIPPING_THRESHOLD_INR,
};

function computeSummary(items: CartItemDTO[]): CartSummary {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalInr = items.reduce((sum, item) => sum + item.lineTotalInr, 0);
  const mrpTotalInr = items.reduce((sum, item) => sum + item.lineMrpInr, 0);
  const savingsInr = Math.max(0, mrpTotalInr - subtotalInr);
  const shippingInr =
    subtotalInr === 0 || subtotalInr >= FREE_SHIPPING_THRESHOLD_INR
      ? 0
      : STANDARD_SHIPPING_FEE_INR;
  const totalInr = subtotalInr + shippingInr;
  const freeShippingRemainingInr = Math.max(0, FREE_SHIPPING_THRESHOLD_INR - subtotalInr);

  return {
    items,
    itemCount,
    subtotalInr,
    mrpTotalInr,
    savingsInr,
    shippingInr,
    totalInr,
    freeShippingRemainingInr,
  };
}

function readGuestCart(): GuestCartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is GuestCartEntry =>
        entry &&
        typeof entry.productId === "string" &&
        typeof entry.quantity === "number" &&
        entry.quantity > 0
    );
  } catch {
    return [];
  }
}

function writeGuestCart(entries: GuestCartEntry[]) {
  if (typeof window === "undefined") return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface CartContextValue {
  cart: CartSummary;
  loading: boolean;
  mutating: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (
    product: StoreProduct,
    quantity?: number,
    options?: { openDrawer?: boolean }
  ) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const hydrateGuestEntries = useCallback(async (entries: GuestCartEntry[]) => {
    if (entries.length === 0) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      const res = await fetch("/api/cart/hydrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: entries }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.cart) {
        setCart(data.cart);
        writeGuestCart(
          (data.cart.items as CartItemDTO[]).map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          }))
        );
      }
    } catch {
      // Keep current cart state on network blip
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    try {
      if (user) {
        const guestItems = readGuestCart();
        if (guestItems.length > 0) {
          const res = await fetch("/api/cart/merge", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: guestItems }),
          });
          if (res.ok) {
            const data = await res.json();
            writeGuestCart([]);
            setCart(data.cart ?? EMPTY_CART);
            return;
          }
        }

        const res = await fetch("/api/cart", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setCart(data.cart ?? EMPTY_CART);
        } else {
          setCart(EMPTY_CART);
        }
      } else {
        const guestItems = readGuestCart();
        await hydrateGuestEntries(guestItems);
      }
    } finally {
      setLoading(false);
    }
  }, [user, authLoading, hydrateGuestEntries]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = useCallback(
    async (
      product: StoreProduct,
      quantity = 1,
      options?: { openDrawer?: boolean }
    ) => {
      if (product.stock <= 0) return;
      const shouldOpen = options?.openDrawer ?? true;
      setMutating(true);

      try {
        if (user) {
          const res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: product.id, quantity }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.cart) setCart(data.cart);
          }
        } else {
          const currentItems = [...cart.items];
          const existingIdx = currentItems.findIndex(
            (i) => i.productId === product.id
          );
          const maxAllowed = Math.min(product.stock, MAX_QTY_PER_ITEM);

          if (existingIdx >= 0) {
            const existing = currentItems[existingIdx];
            const nextQty = Math.min(existing.quantity + quantity, maxAllowed);
            currentItems[existingIdx] = {
              ...existing,
              priceInr: product.priceInr,
              mrpInr: product.mrpInr,
              stock: product.stock,
              quantity: nextQty,
              lineTotalInr: product.priceInr * nextQty,
              lineMrpInr: product.mrpInr * nextQty,
            };
          } else {
            const nextQty = Math.min(quantity, maxAllowed);
            currentItems.push({
              productId: product.id,
              slug: product.slug,
              sku: product.sku,
              name: product.name,
              volume: product.volume,
              image: product.image,
              category: product.category,
              priceInr: product.priceInr,
              mrpInr: product.mrpInr,
              stock: product.stock,
              quantity: nextQty,
              lineTotalInr: product.priceInr * nextQty,
              lineMrpInr: product.mrpInr * nextQty,
            });
          }

          const updatedSummary = computeSummary(currentItems);
          setCart(updatedSummary);
          writeGuestCart(
            currentItems.map((i) => ({ productId: i.productId, quantity: i.quantity }))
          );
        }

        if (shouldOpen) {
          setDrawerOpen(true);
        }
      } finally {
        setMutating(false);
      }
    },
    [user, cart.items]
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      setMutating(true);
      try {
        if (user) {
          const res = await fetch("/api/cart", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId, quantity }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data.cart) setCart(data.cart);
          }
        } else {
          const nextItems = cart.items
            .map((item) => {
              if (item.productId !== productId) return item;
              if (quantity <= 0) return null;
              const clamped = Math.min(quantity, item.stock, MAX_QTY_PER_ITEM);
              return {
                ...item,
                quantity: clamped,
                lineTotalInr: item.priceInr * clamped,
                lineMrpInr: item.mrpInr * clamped,
              };
            })
            .filter((item): item is CartItemDTO => item !== null);

          setCart(computeSummary(nextItems));
          writeGuestCart(
            nextItems.map((i) => ({ productId: i.productId, quantity: i.quantity }))
          );
        }
      } finally {
        setMutating(false);
      }
    },
    [user, cart.items]
  );

  const removeItem = useCallback(
    async (productId: string) => {
      await updateQuantity(productId, 0);
    },
    [updateQuantity]
  );

  const clearCart = useCallback(async () => {
    setMutating(true);
    try {
      if (user) {
        const res = await fetch("/api/cart", { method: "DELETE" });
        if (res.ok) {
          const data = await res.json();
          setCart(data.cart ?? EMPTY_CART);
        }
      } else {
        writeGuestCart([]);
        setCart(EMPTY_CART);
      }
    } finally {
      setMutating(false);
    }
  }, [user]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        mutating,
        drawerOpen,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
