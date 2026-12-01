"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { ProductCard } from "@/components/catalog/product-card";
import { useFavorites } from "@/hooks/use-favorites";
import { fetchProducts } from "@/services/catalog";
import type { Product } from "@/types/storefront";

export default function FavoritesPage() {
  const { favoriteIds } = useFavorites();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts({ pageSize: 60 })
      .then((res) => setAllProducts(res.items))
      .finally(() => setLoading(false));
  }, []);

  const favProducts = allProducts.filter((p) => favoriteIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="pb-6 border-b border-[var(--border-hairline)] flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            Saved Wishlist
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">
            Favorites ({favProducts.length})
          </h1>
        </div>
        <Link href="/shop" className="text-xs uppercase tracking-[0.14em] underline">
          Continue Shopping
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="aspect-[3/4] bg-[var(--bg-stone)] animate-pulse" />
          ))}
        </div>
      ) : favProducts.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center space-y-4">
          <Heart className="w-8 h-8 mx-auto text-[var(--ink-muted)]" strokeWidth={1.3} />
          <p className="font-display text-2xl">No favorites saved yet</p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Tap the heart icon on any garment to save it here for later.
          </p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em]"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {favProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
