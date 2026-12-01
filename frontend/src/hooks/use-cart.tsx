"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { storeConfig } from "@/lib/config";
import { getProductBySlug } from "@/services/catalog";
import type { CartItem, Product, ProductVariant } from "@/types/storefront";

const CART_STORAGE_KEY = "fospa_d2c_cart_v1";
const CART_EVENT = "fospa-cart-storage-change";
const EMPTY_ITEMS: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_ITEMS;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_ITEMS;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_ITEMS;
    return cachedParsed;
  } catch {
    return EMPTY_ITEMS;
  }
}

function writeCartSnapshot(items: CartItem[]): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(items);
    cachedRaw = serialized;
    cachedParsed = items;
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function subscribeCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

const subscribeNoop = () => () => {};

interface CartActionResult {
  ok: boolean;
  message?: string;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  isHydrated: boolean;
  itemCount: number;
  subtotal: number;
  originalSubtotal: number;
  totalSavings: number;
  shippingFee: number;
  freeShippingRemaining: number;
  total: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: Product,
    variant: ProductVariant,
    quantity?: number
  ) => CartActionResult;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => CartActionResult;
  updateVariant: (
    oldVariantId: string,
    newVariant: ProductVariant
  ) => CartActionResult;
  clearCart: () => void;
  getAvailableVariantsForItem: (item: CartItem) => ProductVariant[];
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    () => EMPTY_ITEMS
  );
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = useState(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1): CartActionResult => {
      if (variant.stockQuantity <= 0) {
        return { ok: false, message: "Selected size & colour is out of stock." };
      }
      if (quantity < 1) {
        return { ok: false, message: "Quantity must be at least 1." };
      }

      const prev = readCartSnapshot();
      const existingIndex = prev.findIndex((i) => i.variantId === variant.id);
      const unitPrice = variant.priceOverride ?? product.basePrice;
      const primaryImage =
        product.images.find((img) => img.colourSlug === variant.colour.slug)
          ?.url ||
        product.images.find((img) => img.isPrimary)?.url ||
        product.images[0]?.url ||
        "/images/prod-men-linen-shirt.jpg";

      let outcome: CartActionResult = { ok: true };

      if (existingIndex > -1) {
        const existing = prev[existingIndex];
        const requestedQty = existing.quantity + quantity;
        const next = [...prev];
        if (requestedQty > variant.stockQuantity) {
          outcome = {
            ok: false,
            message: `Only ${variant.stockQuantity} unit(s) available for this variant.`,
          };
          next[existingIndex] = {
            ...existing,
            quantity: variant.stockQuantity,
            maxStock: variant.stockQuantity,
          };
        } else {
          next[existingIndex] = {
            ...existing,
            quantity: requestedQty,
            maxStock: variant.stockQuantity,
          };
        }
        writeCartSnapshot(next);
      } else {
        const safeQty = Math.min(quantity, variant.stockQuantity);
        if (quantity > variant.stockQuantity) {
          outcome = {
            ok: false,
            message: `Only ${variant.stockQuantity} unit(s) available in stock.`,
          };
        }

        const nextItem: CartItem = {
          variantId: variant.id,
          productId: product.id,
          productSlug: product.slug,
          productCode: product.productCode,
          productName: product.name,
          genderGroup: product.genderGroup,
          imageUrl: primaryImage,
          size: variant.size,
          colour: variant.colour,
          unitPrice,
          originalPrice: product.originalPrice,
          quantity: safeQty,
          maxStock: variant.stockQuantity,
        };
        writeCartSnapshot([...prev, nextItem]);
      }

      setIsOpen(true);
      return outcome;
    },
    []
  );

  const removeItem = useCallback((variantId: string) => {
    const prev = readCartSnapshot();
    writeCartSnapshot(prev.filter((item) => item.variantId !== variantId));
  }, []);

  const updateQuantity = useCallback(
    (variantId: string, quantity: number): CartActionResult => {
      const prev = readCartSnapshot();
      if (quantity < 1) {
        writeCartSnapshot(prev.filter((item) => item.variantId !== variantId));
        return { ok: true };
      }

      let outcome: CartActionResult = { ok: true };
      const next = prev.map((item) => {
        if (item.variantId !== variantId) return item;
        if (quantity > item.maxStock) {
          outcome = {
            ok: false,
            message: `Maximum ${item.maxStock} available in stock.`,
          };
          return { ...item, quantity: item.maxStock };
        }
        return { ...item, quantity };
      });
      writeCartSnapshot(next);
      return outcome;
    },
    []
  );

  const updateVariant = useCallback(
    (oldVariantId: string, newVariant: ProductVariant): CartActionResult => {
      if (newVariant.stockQuantity <= 0) {
        return { ok: false, message: "Selected variant is out of stock." };
      }

      const prev = readCartSnapshot();
      const current = prev.find((i) => i.variantId === oldVariantId);
      if (!current || oldVariantId === newVariant.id) return { ok: true };

      const product = getProductBySlug(current.productSlug);
      const matchingImage =
        product?.images.find((img) => img.colourSlug === newVariant.colour.slug)
          ?.url || current.imageUrl;

      let outcome: CartActionResult = { ok: true };
      const duplicateTarget = prev.find((i) => i.variantId === newVariant.id);

      if (duplicateTarget) {
        const mergedQty = Math.min(
          duplicateTarget.quantity + current.quantity,
          newVariant.stockQuantity
        );
        if (duplicateTarget.quantity + current.quantity > newVariant.stockQuantity) {
          outcome = {
            ok: false,
            message: `Merged quantity capped at ${newVariant.stockQuantity} available units.`,
          };
        }
        const next = prev
          .filter((i) => i.variantId !== oldVariantId)
          .map((i) =>
            i.variantId === newVariant.id
              ? { ...i, quantity: mergedQty, maxStock: newVariant.stockQuantity }
              : i
          );
        writeCartSnapshot(next);
        return outcome;
      }

      const safeQty = Math.min(current.quantity, newVariant.stockQuantity);
      if (current.quantity > newVariant.stockQuantity) {
        outcome = {
          ok: false,
          message: `Quantity adjusted to ${newVariant.stockQuantity} available units.`,
        };
      }

      const next = prev.map((i) =>
        i.variantId === oldVariantId
          ? {
              ...i,
              variantId: newVariant.id,
              size: newVariant.size,
              colour: newVariant.colour,
              imageUrl: matchingImage,
              quantity: safeQty,
              maxStock: newVariant.stockQuantity,
              unitPrice: newVariant.priceOverride ?? i.unitPrice,
            }
          : i
      );
      writeCartSnapshot(next);
      return outcome;
    },
    []
  );

  const clearCart = useCallback(() => {
    writeCartSnapshot(EMPTY_ITEMS);
  }, []);

  const getAvailableVariantsForItem = useCallback((item: CartItem): ProductVariant[] => {
    const product = getProductBySlug(item.productSlug);
    return product?.variants ?? [];
  }, []);

  const metrics = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const originalSubtotal = items.reduce(
      (sum, item) => sum + (item.originalPrice ?? item.unitPrice) * item.quantity,
      0
    );
    const totalSavings = Math.max(0, originalSubtotal - subtotal);
    const shippingFee =
      items.length === 0
        ? 0
        : subtotal >= storeConfig.shipping.freeThreshold
        ? 0
        : storeConfig.shipping.flatFee;
    const freeShippingRemaining =
      items.length === 0
        ? storeConfig.shipping.freeThreshold
        : Math.max(0, storeConfig.shipping.freeThreshold - subtotal);
    const total = subtotal + shippingFee;

    return {
      itemCount,
      subtotal,
      originalSubtotal,
      totalSavings,
      shippingFee,
      freeShippingRemaining,
      total,
    };
  }, [items]);

  const value: CartContextValue = {
    items,
    isOpen,
    isHydrated,
    ...metrics,
    openCart,
    closeCart,
    addItem,
    removeItem,
    updateQuantity,
    updateVariant,
    clearCart,
    getAvailableVariantsForItem,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
