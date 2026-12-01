"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";
import { useFavorites } from "@/hooks/use-favorites";
import { calcDiscountPercent, formatINR } from "@/lib/format";
import type { Product } from "@/types/storefront";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const fav = isFavorite(product.id);
  const primaryImage =
    product.images.find((img) => img.isPrimary)?.url ||
    product.images[0]?.url ||
    "/images/prod-men-linen-shirt.jpg";
  const discount = calcDiscountPercent(product.basePrice, product.originalPrice);
  const hasStock = product.variants.some((v) => v.stockQuantity > 0);

  return (
    <article className="group flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--bg-subtle)] mb-3.5"
      >
        <Image
          src={primaryImage}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />

        {/* Editorial Micro-Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.isNewArrival && (
            <span className="bg-[var(--bg-canvas)]/95 text-[var(--ink-primary)] text-[10px] tracking-[0.14em] uppercase px-2 py-0.5 font-medium">
              New
            </span>
          )}
          {discount !== null && (
            <span className="bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 font-medium tabular-nums">
              -{discount}%
            </span>
          )}
          {!hasStock && (
            <span className="bg-[var(--accent-danger)] text-white text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 font-medium">
              Sold Out
            </span>
          )}
        </div>

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product.id);
          }}
          aria-label={fav ? "Remove from favorites" : "Add to favorites"}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[var(--bg-canvas)]/90 flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)] transition-colors shadow-sm"
        >
          <Heart
            className={`w-4 h-4 ${fav ? "fill-[var(--ink-primary)]" : ""}`}
            strokeWidth={1.6}
          />
        </button>
      </Link>

      <div className="flex flex-col flex-1 justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[var(--ink-muted)] truncate">
              {product.genderGroup} &middot; {product.categoryName}
            </p>
            <div className="flex items-center gap-1 shrink-0" aria-label="Available colours">
              {product.availableColours.slice(0, 4).map((colour) => (
                <span
                  key={colour.id}
                  title={colour.name}
                  className="w-2.5 h-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: colour.hexCode }}
                />
              ))}
            </div>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="block text-sm font-medium text-[var(--ink-primary)] leading-snug group-hover:underline underline-offset-4"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {formatINR(product.basePrice)}
          </span>
          {product.originalPrice && product.originalPrice > product.basePrice && (
            <span className="text-xs text-[var(--ink-muted)] line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
