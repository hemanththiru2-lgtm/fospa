"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    itemCount,
    subtotal,
    shippingFee,
    freeShippingRemaining,
    total,
    removeItem,
    updateQuantity,
    updateVariant,
    getAvailableVariantsForItem,
  } = useCart();

  const [feedback, setFeedback] = useState<string | null>(null);

  const handleQtyChange = (variantId: string, nextQty: number) => {
    const res = updateQuantity(variantId, nextQty);
    if (!res.ok && res.message) {
      setFeedback(res.message);
    } else {
      setFeedback(null);
    }
  };

  const handleVariantSwap = (
    itemVariantId: string,
    nextSize: string,
    nextColourSlug: string,
    variants: ReturnType<typeof getAvailableVariantsForItem>
  ) => {
    const match = variants.find(
      (v) => v.size === nextSize && v.colour.slug === nextColourSlug
    );
    if (!match) return;
    const res = updateVariant(itemVariantId, match);
    if (!res.ok && res.message) {
      setFeedback(res.message);
    } else {
      setFeedback(null);
    }
  };

  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotal / Math.max(1, storeConfig.shipping.freeThreshold)) * 100)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
            aria-label="Shopping Bag"
            data-testid="cart-drawer"
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] flex flex-col shadow-xl"
          >
            {/* Header */}
            <div className="px-6 h-16 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
                <h2 className="text-xs uppercase tracking-[0.16em] font-semibold">
                  Shopping Bag ({itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close shopping bag"
                className="p-2 -mr-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {items.length > 0 && (
              <div className="px-6 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] space-y-2">
                <p className="text-xs text-[var(--ink-secondary)]">
                  {freeShippingRemaining === 0
                    ? "You have unlocked complimentary standard shipping."
                    : `Add ${formatINR(freeShippingRemaining)} more for complimentary shipping.`}
                </p>
                <div className="w-full h-1 bg-[var(--border-hairline)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--ink-primary)] transition-all duration-300"
                    style={{ width: `${freeShippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {feedback && (
              <div className="mx-6 mt-4 px-3 py-2 bg-[#fdf2f2] border border-[#f5c2c2] text-xs text-[var(--accent-danger)]">
                {feedback}
              </div>
            )}

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] flex items-center justify-center">
                    <ShoppingBag
                      className="w-5 h-5 text-[var(--ink-muted)]"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-xl text-[var(--ink-primary)]">
                      Your bag is currently empty
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] max-w-xs">
                      Explore our Men&apos;s, Teens&apos;, and Boys&apos; collections to add
                      garments to your bag.
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-2 px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-medium hover:opacity-90 transition-opacity"
                  >
                    Explore Catalogue
                  </Link>
                </div>
              ) : (
                items.map((item) => {
                  const variants = getAvailableVariantsForItem(item);
                  const sizesForColour = variants.filter(
                    (v) => v.colour.slug === item.colour.slug
                  );
                  const uniqueColours = Array.from(
                    new Map(variants.map((v) => [v.colour.slug, v.colour])).values()
                  );

                  return (
                    <div
                      key={item.variantId}
                      className="flex gap-4 pb-5 border-b border-[var(--border-hairline)] last:border-b-0"
                    >
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeCart}
                        className="relative w-20 aspect-[3/4] bg-[var(--bg-subtle)] shrink-0 overflow-hidden"
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.productSlug}`}
                              onClick={closeCart}
                              className="text-sm font-medium text-[var(--ink-primary)] hover:underline line-clamp-1"
                            >
                              {item.productName}
                            </Link>
                            <p className="text-[11px] text-[var(--ink-muted)] uppercase tracking-[0.08em]">
                              {item.productCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.variantId)}
                            aria-label={`Remove ${item.productName}`}
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--accent-danger)] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>

                        {/* Inline Size & Colour Selectors */}
                        {variants.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            <select
                              aria-label={`Select size for ${item.productName}`}
                              value={item.size}
                              onChange={(e) =>
                                handleVariantSwap(
                                  item.variantId,
                                  e.target.value,
                                  item.colour.slug,
                                  variants
                                )
                              }
                              className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 focus:outline-none focus:border-[var(--ink-primary)]"
                            >
                              {sizesForColour.map((v) => (
                                <option
                                  key={v.id}
                                  value={v.size}
                                  disabled={v.stockQuantity <= 0}
                                >
                                  Size: {v.size}
                                  {v.stockQuantity <= 0 ? " (Out)" : ""}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label={`Select colour for ${item.productName}`}
                              value={item.colour.slug}
                              onChange={(e) =>
                                handleVariantSwap(
                                  item.variantId,
                                  item.size,
                                  e.target.value,
                                  variants
                                )
                              }
                              className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 focus:outline-none focus:border-[var(--ink-primary)]"
                            >
                              {uniqueColours.map((c) => (
                                <option key={c.slug} value={c.slug}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                handleQtyChange(item.variantId, item.quantity - 1)
                              }
                              className="p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                handleQtyChange(item.variantId, item.quantity + 1)
                              }
                              className="p-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <p className="text-sm font-semibold tabular-nums">
                            {formatINR(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Totals */}
            {items.length > 0 && (
              <div className="p-6 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>Shipping (Estimated)</span>
                    <span className="tabular-nums">
                      {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold text-[var(--ink-primary)] pt-2 border-t border-[var(--border-hairline)]">
                    <span>Total</span>
                    <span className="tabular-nums">{formatINR(total)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/cart"
                    onClick={closeCart}
                    className="py-3 text-center border border-[var(--ink-primary)] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="py-3 px-4 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                  >
                    <span>Checkout</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
