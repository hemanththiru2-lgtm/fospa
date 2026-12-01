"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import { calcDiscountPercent, formatINR } from "@/lib/format";
import { storeConfig } from "@/lib/config";
import { useCart } from "@/hooks/use-cart";
import { ProductCard } from "@/components/catalog/product-card";
import type { Product } from "@/types/storefront";

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
}

export function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const { addItem } = useCart();

  const [selectedColourSlug, setSelectedColourSlug] = useState<string>(
    product.availableColours[0]?.slug || ""
  );
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [activeImageUrl, setActiveImageUrl] = useState<string>(
    product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || ""
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  const selectedColour = product.availableColours.find(
    (c) => c.slug === selectedColourSlug
  );

  const selectedVariant = useMemo(() => {
    if (!selectedColourSlug || !selectedSize) return undefined;
    return product.variants.find(
      (v) => v.colour.slug === selectedColourSlug && v.size === selectedSize
    );
  }, [product.variants, selectedColourSlug, selectedSize]);

  const sizeStockMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of product.variants) {
      if (v.colour.slug === selectedColourSlug) {
        map.set(v.size, v.stockQuantity);
      }
    }
    return map;
  }, [product.variants, selectedColourSlug]);

  const effectivePrice = selectedVariant?.priceOverride ?? product.basePrice;
  const discountPercent = calcDiscountPercent(
    effectivePrice,
    product.originalPrice
  );

  const handleColourChange = (colourSlug: string) => {
    setSelectedColourSlug(colourSlug);
    setValidationError(null);
    setAddedBanner(null);

    const matchingImg = product.images.find((img) => img.colourSlug === colourSlug);
    if (matchingImg) {
      setActiveImageUrl(matchingImg.url);
    }

    if (selectedSize) {
      const nextVariant = product.variants.find(
        (v) => v.colour.slug === colourSlug && v.size === selectedSize
      );
      if (nextVariant && nextVariant.stockQuantity > 0) {
        setQuantity((q) => Math.min(q, nextVariant.stockQuantity));
      } else {
        setQuantity(1);
      }
    }
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
    setValidationError(null);
    setAddedBanner(null);
    const stock = sizeStockMap.get(size) ?? 0;
    if (stock > 0) {
      setQuantity((q) => Math.min(q, stock));
    }
  };

  const handleAddToCart = () => {
    if (!selectedColourSlug) {
      setValidationError("Please choose a colour before adding to bag.");
      return;
    }
    if (!selectedSize) {
      setValidationError("Please select your size before adding to bag.");
      return;
    }
    if (!selectedVariant || selectedVariant.stockQuantity <= 0) {
      setValidationError("This size and colour combination is currently out of stock.");
      return;
    }

    const result = addItem(product, selectedVariant, quantity);
    if (!result.ok && result.message) {
      setValidationError(result.message);
      return;
    }

    setValidationError(null);
    setAddedBanner(
      `Added ${quantity} × ${product.name} (${selectedSize}, ${selectedColour?.name}) to bag.`
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)] mb-8 flex-wrap"
      >
        <Link href="/" className="hover:text-[var(--ink-primary)]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/${product.genderGroup}`}
          className="capitalize hover:text-[var(--ink-primary)]"
        >
          {product.genderGroup}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[var(--ink-primary)] font-medium truncate">
          {product.name}
        </span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Gallery */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-20 shrink-0">
            {product.images.map((img) => {
              const isSelected = activeImageUrl === img.url;
              return (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageUrl(img.url)}
                  aria-label={`View ${img.alt}`}
                  className={`relative w-16 sm:w-20 aspect-[3/4] shrink-0 overflow-hidden bg-[var(--bg-subtle)] border transition-colors ${
                    isSelected
                      ? "border-[var(--ink-primary)]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 aspect-[3/4] bg-[var(--bg-subtle)] overflow-hidden">
            <Image
              src={activeImageUrl}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Product Info & Variant Selector */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 pb-5 border-b border-[var(--border-hairline)]">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              {product.productCode} &middot; {product.fitType}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink-primary)] leading-tight">
              {product.name}
            </h1>
            <p className="text-sm text-[var(--ink-secondary)]">
              {product.shortTagline}
            </p>

            <div className="pt-2 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[var(--ink-primary)]">
                {formatINR(effectivePrice)}
              </span>
              {product.originalPrice && product.originalPrice > effectivePrice && (
                <>
                  <span className="text-base text-[var(--ink-muted)] line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                  {discountPercent && (
                    <span className="text-xs uppercase tracking-[0.12em] font-semibold text-[var(--accent-olive)]">
                      Save {discountPercent}%
                    </span>
                  )}
                </>
              )}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Inclusive of all taxes
            </p>
          </div>

          {/* Colour Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.14em] font-semibold">
                Colour:{" "}
                <span className="font-normal text-[var(--ink-secondary)]">
                  {selectedColour?.name}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              {product.availableColours.map((colour) => {
                const active = colour.slug === selectedColourSlug;
                return (
                  <button
                    key={colour.slug}
                    type="button"
                    onClick={() => handleColourChange(colour.slug)}
                    aria-label={`Select colour ${colour.name}`}
                    title={colour.name}
                    className={`w-8 h-8 rounded-full border transition-all ${
                      active
                        ? "ring-2 ring-offset-2 ring-[var(--ink-primary)] border-black/30"
                        : "border-black/20 hover:scale-105"
                    }`}
                    style={{ backgroundColor: colour.hexCode }}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.14em] font-semibold">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink-primary)]"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {product.availableSizes.map((size) => {
                const stock = sizeStockMap.get(size) ?? 0;
                const isOut = stock <= 0;
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={isOut}
                    onClick={() => handleSizeSelect(size)}
                    className={`py-2.5 px-1 text-xs font-medium whitespace-nowrap border transition-colors ${
                      isOut
                        ? "border-[var(--border-hairline)] text-[var(--ink-muted)] bg-[var(--bg-subtle)] line-through cursor-not-allowed opacity-60"
                        : active
                        ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] border-[var(--ink-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {/* Live Stock Status */}
            {selectedVariant && (
              <p className="text-xs">
                {selectedVariant.stockQuantity <= 0 ? (
                  <span className="text-[var(--accent-danger)] font-medium">
                    Out of stock in this size &amp; colour
                  </span>
                ) : selectedVariant.stockQuantity <= 5 ? (
                  <span className="text-[#9a5b13] font-medium">
                    Low stock — only {selectedVariant.stockQuantity} left
                  </span>
                ) : (
                  <span className="text-[var(--accent-success)] font-medium">
                    In stock ({selectedVariant.stockQuantity} available)
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Quantity & Add to Cart */}
          <div className="space-y-3 pt-1">
            <div className="flex gap-3">
              <div className="inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-3 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 text-sm font-medium tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      selectedVariant
                        ? Math.min(selectedVariant.stockQuantity, q + 1)
                        : q + 1
                    )
                  }
                  className="px-3.5 py-3 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                data-testid="add-to-cart-button"
                className="flex-1 py-3.5 px-6 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold hover:opacity-90 transition-opacity"
              >
                Add to Bag
              </button>
            </div>

            {validationError && (
              <p
                role="alert"
                className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] px-3 py-2"
              >
                {validationError}
              </p>
            )}

            {addedBanner && (
              <p className="text-xs text-[var(--accent-success)] bg-[#f2f8f4] border border-[#c3e2cc] px-3 py-2 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{addedBanner}</span>
              </p>
            )}
          </div>

          {/* Product Details & Care */}
          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-5 text-sm">
            <div className="space-y-1.5">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
                Description
              </h2>
              <p className="text-[var(--ink-secondary)] leading-relaxed">
                {product.description}
              </p>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
                Fabric &amp; Craft
              </h2>
              <p className="text-[var(--ink-secondary)] leading-relaxed">
                {product.fabricInfo}
              </p>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xs uppercase tracking-[0.14em] font-semibold">
                Wash &amp; Care
              </h2>
              <p className="text-[var(--ink-secondary)] leading-relaxed">
                {product.careInstructions}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs text-[var(--ink-secondary)]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[var(--ink-primary)] shrink-0" />
                <span>
                  Free shipping above {formatINR(storeConfig.shipping.freeThreshold)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ink-primary)] shrink-0" />
                <span>WhatsApp order confirmation &amp; UPI</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[var(--border-hairline)]">
          <h2 className="font-display text-3xl font-normal mb-8">
            You May Also Pair With
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]">
          <div className="bg-[var(--bg-canvas)] border border-[var(--border-hairline)] w-full max-w-lg p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                  Measurements (Inches)
                </p>
                <h3 className="font-display text-2xl">
                  {product.genderGroup.toUpperCase()} Size Guide
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="p-2 -mr-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    <th className="py-2.5 pr-4">Size</th>
                    <th className="py-2.5 pr-4">Chest</th>
                    <th className="py-2.5 pr-4">Shoulder</th>
                    <th className="py-2.5">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] tabular-nums">
                  {product.sizeGuide.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 pr-4 font-semibold">{row.size}</td>
                      <td className="py-2.5 pr-4">{row.chestInches}&quot;</td>
                      <td className="py-2.5 pr-4">{row.shoulderInches}&quot;</td>
                      <td className="py-2.5">{row.lengthInches}&quot;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-[var(--ink-secondary)]">
              Garment measurements shown are approximate and configurable per production lot.
            </p>
          </div>
        </div>
      )}

      {/* Sticky Mobile Add-to-Bag Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] px-4 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-[var(--ink-secondary)] truncate">
            {selectedSize ? `Size ${selectedSize}` : "Select a size"} &middot;{" "}
            {selectedColour?.name}
          </p>
          <p className="text-base font-semibold tabular-nums">
            {formatINR(effectivePrice)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          className="px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold shrink-0"
        >
          Add to Bag
        </button>
      </div>
    </div>
  );
}
