"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Archive, Edit3, Plus, Search } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { formatINR } from "@/lib/format";
import {
  archiveAdminProduct,
  fetchAdminProducts,
  updateAdminProduct,
} from "@/services/admin";
import type { Product } from "@/types/storefront";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<(Product & { isActive?: boolean })[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts(1, search);
      setProducts(res.items as (Product & { isActive?: boolean })[]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleArchive = async (p: Product) => {
    if (!window.confirm(`Archive "${p.name}"? It will be hidden from the storefront.`)) {
      return;
    }
    await archiveAdminProduct(p.id);
    setFeedback(`Archived "${p.name}".`);
    await loadProducts();
  };

  const handleRestore = async (p: Product) => {
    await updateAdminProduct(p.id, { isActive: true });
    setFeedback(`Restored "${p.name}" to active catalog.`);
    await loadProducts();
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Catalog Management
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">Products</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or code..."
                className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[var(--ink-primary)]"
              />
            </div>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold hover:opacity-90"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Product</span>
            </Link>
          </div>
        </div>

        {feedback && (
          <p className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
            {feedback}
          </p>
        )}

        {loading ? (
          <div className="h-64 bg-[var(--bg-stone)] animate-pulse" />
        ) : products.length === 0 ? (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--ink-muted)]">
            No products found.
          </div>
        ) : (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                  <th className="p-4 font-medium">Product</th>
                  <th className="p-4 font-medium">Code</th>
                  <th className="p-4 font-medium">Group / Category</th>
                  <th className="p-4 font-medium">Price</th>
                  <th className="p-4 font-medium">Stock</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {products.map((p) => {
                  const totalStock = p.variants.reduce((acc, v) => acc + v.stockQuantity, 0);
                  const active = p.isActive !== false;
                  return (
                    <tr key={p.id}>
                      <td className="p-4 font-medium">{p.name}</td>
                      <td className="p-4 text-xs text-[var(--ink-muted)] font-mono">
                        {p.productCode}
                      </td>
                      <td className="p-4 text-xs capitalize">
                        {p.genderGroup} / {p.categoryName}
                      </td>
                      <td className="p-4 tabular-nums">
                        {formatINR(Number(p.basePrice))}
                        {p.originalPrice ? (
                          <span className="ml-1.5 text-xs line-through text-[var(--ink-muted)]">
                            {formatINR(Number(p.originalPrice))}
                          </span>
                        ) : null}
                      </td>
                      <td className="p-4 tabular-nums text-xs">
                        {totalStock} ({p.variants.length} variants)
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-block text-[11px] px-2 py-0.5 border ${
                            active
                              ? "border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
                              : "border-[#f5c2c2] bg-[#fdf2f2] text-[var(--accent-danger)]"
                          }`}
                        >
                          {active ? "Active" : "Archived"}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-3 whitespace-nowrap">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] underline"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Link>
                        {active ? (
                          <button
                            type="button"
                            onClick={() => handleArchive(p)}
                            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-[var(--accent-danger)] hover:opacity-75"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Archive</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRestore(p)}
                            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] underline"
                          >
                            Restore
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
