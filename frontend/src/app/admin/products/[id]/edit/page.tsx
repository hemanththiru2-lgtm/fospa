"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star, Trash2, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  deleteProductImage,
  fetchAdminProduct,
  setPrimaryProductImage,
  updateAdminProduct,
  uploadProductImage,
} from "@/services/admin";
import { ApiError } from "@/services/api-client";
import type { Product } from "@/types/storefront";

const COLOURS = [
  { slug: "ivory-sand", name: "Ivory Sand" },
  { slug: "charcoal", name: "Charcoal" },
  { slug: "olive-moss", name: "Olive Moss" },
  { slug: "slate-blue", name: "Slate Blue" },
  { slug: "sage-green", name: "Sage Green" },
  { slug: "indigo-wash", name: "Indigo Wash" },
  { slug: "deep-navy", name: "Deep Navy" },
  { slug: "warm-stone", name: "Warm Stone" },
];

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [product, setProduct] = useState<(Product & { isActive?: boolean }) | null>(null);
  const [name, setName] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [uploadColour, setUploadColour] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    const p = await fetchAdminProduct(id);
    setProduct(p);
    setName(p.name);
    // ProductOut returns basePrice as effective retail price and originalPrice if discounted
    const mrp = p.originalPrice ?? p.basePrice;
    const disc = p.originalPrice ? p.basePrice : null;
    setBasePrice(String(mrp));
    setDiscountPrice(disc ? String(disc) : "");
    setDescription(p.description);
    setIsActive(p.isActive !== false);
    setIsNewArrival(p.isNewArrival);
    setIsBestSeller(p.isBestSeller);
    setIsFeatured(p.isFeatured);
  }, [id]);

  useEffect(() => {
    loadProduct().catch((err) => setError(err?.message || "Failed to load product"));
  }, [loadProduct]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      await updateAdminProduct(id, {
        name: name.trim(),
        basePrice: Number(basePrice),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        isActive,
        isNewArrival,
        isBestSeller,
        isFeatured,
      });
      setFeedback("Product updated.");
      await loadProduct();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to update product.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of files) {
        await uploadProductImage(id, file, {
          colourSlug: uploadColour || undefined,
          altText: name,
        });
      }
      setFeedback(`Uploaded ${files.length} image(s).`);
      await loadProduct();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <AdminShell>
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              {product?.productCode || "Product"}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">
              Edit Product
            </h1>
          </div>
          <Link
            href="/admin/products"
            className="text-xs uppercase tracking-[0.14em] underline"
          >
            &larr; Back to Products
          </Link>
        </div>

        {error && (
          <p className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] p-3">
            {error}
          </p>
        )}
        {feedback && (
          <p className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
            {feedback}
          </p>
        )}

        {!product ? (
          <div className="h-64 bg-[var(--bg-stone)] animate-pulse" />
        ) : (
          <>
            <form
              onSubmit={handleSave}
              className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4"
            >
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                    MRP / Base Price (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                    Sale Price (₹, optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-6 text-xs">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active (Visible on Storefront)</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                  />
                  <span>New Arrival</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isBestSeller}
                    onChange={(e) => setIsBestSeller(e.target.checked)}
                  />
                  <span>Best Seller</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>Featured</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </form>

            <section className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
                <h2 className="text-xs uppercase tracking-[0.16em] font-semibold">
                  Product Images ({product.images.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={uploadColour}
                    onChange={(e) => setUploadColour(e.target.value)}
                    className="border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                  >
                    <option value="">All Colours</option>
                    {COLOURS.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.12em] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? "Uploading..." : "Upload Images"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {product.images.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">No images uploaded yet.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {product.images.map((img) => (
                    <div
                      key={img.id}
                      className="border border-[var(--border-hairline)] p-2 space-y-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="w-full h-36 object-cover"
                      />
                      <p className="text-[11px] text-[var(--ink-muted)] truncate">
                        {img.colourSlug || "All colours"}
                      </p>
                      <div className="flex items-center justify-between text-xs">
                        {img.isPrimary ? (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Star className="w-3 h-3 fill-current" /> Primary
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              await setPrimaryProductImage(id, img.id);
                              await loadProduct();
                            }}
                            className="underline"
                          >
                            Set Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteProductImage(id, img.id);
                            await loadProduct();
                          }}
                          className="text-[var(--accent-danger)] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}
