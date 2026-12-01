"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";

export default function CartPage() {
  const {
    items,
    isHydrated,
    itemCount,
    subtotal,
    totalSavings,
    shippingFee,
    freeShippingRemaining,
    total,
    removeItem,
    updateQuantity,
    updateVariant,
    clearCart,
    getAvailableVariantsForItem,
  } = useCart();

  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isHydrated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="h-8 w-48 bg-[var(--bg-stone)] animate-pulse mb-8" />
        <div className="h-48 bg-[var(--bg-stone)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="flex items-end justify-between border-b border-[var(--border-hairline)] pb-6 mb-10">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Review Selection
          </p>
          <h1 className="font-display text-4xl font-normal">
            Shopping Bag ({itemCount})
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs uppercase tracking-[0.12em] text-[var(--ink-secondary)] hover:text-[var(--accent-danger)] underline underline-offset-4"
          >
            Clear Bag
          </button>
        )}
      </div>

      {feedback && (
        <div className="mb-6 px-4 py-3 bg-[#fdf2f2] border border-[#f5c2c2] text-xs text-[var(--accent-danger)]">
          {feedback}
        </div>
      )}

      {items.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-24 px-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] mx-auto flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-[var(--ink-muted)]" />
          </div>
          <h2 className="font-display text-2xl">Your shopping bag is empty</h2>
          <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
            Browse our latest Men&apos;s, Teens&apos;, and Boys&apos; collections to add
            items to your bag.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-block px-7 py-3.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold"
            >
              Shop Collection
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-8 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {items.map((item) => {
              const variants = getAvailableVariantsForItem(item);
              const sizesForColour = variants.filter(
                (v) => v.colour.slug === item.colour.slug
              );
              const uniqueColours = Array.from(
                new Map(variants.map((v) => [v.colour.slug, v.colour])).values()
              );

              return (
                <div key={item.variantId} className="py-6 flex gap-5">
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="relative w-24 sm:w-28 aspect-[3/4] bg-[var(--bg-subtle)] shrink-0 overflow-hidden"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                          {item.genderGroup} &middot; {item.productCode}
                        </p>
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="text-base font-medium text-[var(--ink-primary)] hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-sm font-medium tabular-nums">
                          {formatINR(item.unitPrice)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent-danger)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap gap-2">
                        {sizesForColour.length > 0 && (
                          <select
                            aria-label={`Size for ${item.productName}`}
                            value={item.size}
                            onChange={(e) => {
                              const next = variants.find(
                                (v) =>
                                  v.size === e.target.value &&
                                  v.colour.slug === item.colour.slug
                              );
                              if (!next) return;
                              const res = updateVariant(item.variantId, next);
                              setFeedback(res.ok ? null : res.message ?? null);
                            }}
                            className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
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
                        )}

                        {uniqueColours.length > 0 && (
                          <select
                            aria-label={`Colour for ${item.productName}`}
                            value={item.colour.slug}
                            onChange={(e) => {
                              const next = variants.find(
                                (v) =>
                                  v.size === item.size &&
                                  v.colour.slug === e.target.value
                              );
                              if (!next) return;
                              const res = updateVariant(item.variantId, next);
                              setFeedback(res.ok ? null : res.message ?? null);
                            }}
                            className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                          >
                            {uniqueColours.map((c) => (
                              <option key={c.slug} value={c.slug}>
                                Colour: {c.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => {
                              const res = updateQuantity(
                                item.variantId,
                                item.quantity - 1
                              );
                              setFeedback(res.ok ? null : res.message ?? null);
                            }}
                            className="p-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 text-xs font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => {
                              const res = updateQuantity(
                                item.variantId,
                                item.quantity + 1
                              );
                              setFeedback(res.ok ? null : res.message ?? null);
                            }}
                            className="p-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <p className="text-base font-semibold tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5 sticky top-24">
              <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-3 border-b border-[var(--border-hairline)]">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-[var(--accent-success)]">
                    <span>Seasonal Savings</span>
                    <span className="tabular-nums">-{formatINR(totalSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>Shipping (Estimated)</span>
                  <span className="tabular-nums">
                    {shippingFee === 0 ? "Complimentary" : formatINR(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold pt-3 border-t border-[var(--border-hairline)]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatINR(total)}</span>
                </div>
              </div>

              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                {freeShippingRemaining === 0
                  ? "Complimentary shipping applied."
                  : `Add ${formatINR(freeShippingRemaining)} more to qualify for free shipping (configurable threshold: ${formatINR(storeConfig.shipping.freeThreshold)}).`}
              </p>

              <Link
                href="/checkout"
                className="w-full py-3.5 px-6 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
