"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { storeConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";
import {
  adjustVariantInventory,
  deleteProductImage,
  fetchAdminProducts,
  setPrimaryProductImage,
  updateAdminProduct,
  uploadProductImage,
} from "@/services/admin";
import { ApiError } from "@/services/api-client";
import type { Product } from "@/types/storefront";

type AdminProduct = Product & { isActive?: boolean };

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

export default function AdminInventoryPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (no gender filter — strictly male brand: Men / Teens / Boys)
  const [tab, setTab] = useState<"all" | "in_stock" | "low_stock">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "archived">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");

  // Selected product in Right-Hand Inspector
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeImageUrl, setActiveImageUrl] = useState<string>("");

  // Editable inspector state
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editMrp, setEditMrp] = useState("");
  const [editDiscount, setEditDiscount] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editNewArrival, setEditNewArrival] = useState(false);
  const [editBestSeller, setEditBestSeller] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [uploadColour, setUploadColour] = useState("");

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts(1, "");
      const list = res.items as AdminProduct[];
      setProducts(list);
      setSelectedId((prev) => prev || (list[0]?.id ?? null));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedId) ?? null,
    [products, selectedId]
  );

  // Sync form fields when selected product changes
  useEffect(() => {
    if (!selectedProduct) return;
    setEditName(selectedProduct.name);
    setEditDesc(selectedProduct.description);
    const mrp = selectedProduct.originalPrice ?? selectedProduct.basePrice;
    const disc = selectedProduct.originalPrice ? selectedProduct.basePrice : null;
    setEditMrp(String(mrp));
    setEditDiscount(disc ? String(disc) : "");
    setEditActive(selectedProduct.isActive !== false);
    setEditNewArrival(selectedProduct.isNewArrival);
    setEditBestSeller(selectedProduct.isBestSeller);

    const primaryImg =
      selectedProduct.images.find((i) => i.isPrimary)?.url ||
      selectedProduct.images[0]?.url ||
      "/images/prod-men-linen-shirt.jpg";
    setActiveImageUrl(primaryImg);

    const nextStocks: Record<string, number> = {};
    selectedProduct.variants.forEach((v) => {
      nextStocks[v.id] = v.stockQuantity;
    });
    setStockDrafts(nextStocks);
  }, [selectedProduct]);

  const counts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    products.forEach((p) => {
      const total = p.variants.reduce((acc, v) => acc + v.stockQuantity, 0);
      if (total > 0) inStock += 1;
      if (p.variants.some((v) => v.stockQuantity <= 5)) lowStock += 1;
    });
    return { all: products.length, inStock, lowStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (tab === "in_stock") {
      list = list.filter((p) => p.variants.some((v) => v.stockQuantity > 0));
    } else if (tab === "low_stock") {
      list = list.filter((p) => p.variants.some((v) => v.stockQuantity <= 5));
    }

    if (statusFilter === "active") {
      list = list.filter((p) => p.isActive !== false);
    } else if (statusFilter === "archived") {
      list = list.filter((p) => p.isActive === false);
    }

    if (categoryFilter !== "all") {
      list = list.filter((p) => p.categorySlug === categoryFilter);
    }

    if (collectionFilter !== "all") {
      list = list.filter((p) => p.genderGroup === collectionFilter);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.productCode.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => Number(a.basePrice) - Number(b.basePrice));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => Number(b.basePrice) - Number(a.basePrice));
    } else {
      list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return list;
  }, [products, tab, statusFilter, categoryFilter, collectionFilter, search, sortBy]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError(null);
    setFeedback(null);

    const mrpVal = Number(editMrp);
    const discVal = editDiscount.trim() ? Number(editDiscount) : null;
    if (!Number.isFinite(mrpVal) || mrpVal <= 0) {
      setError("MRP Price must be greater than 0.");
      return;
    }
    if (discVal !== null && discVal >= mrpVal) {
      setError("Discount Price must be less than MRP Price.");
      return;
    }

    setSaving(true);
    try {
      await updateAdminProduct(selectedProduct.id, {
        name: editName.trim(),
        description: editDesc.trim(),
        basePrice: mrpVal,
        discountPrice: discVal,
        isActive: editActive,
        isNewArrival: editNewArrival,
        isBestSeller: editBestSeller,
      });

      // Update any changed variant stock quantities
      for (const v of selectedProduct.variants) {
        const nextQty = Math.max(0, Number(stockDrafts[v.id] ?? v.stockQuantity));
        if (nextQty !== v.stockQuantity) {
          await adjustVariantInventory(v.id, nextQty);
        }
      }

      setFeedback(`Saved changes & size stock for "${editName.trim()}".`);
      await loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedProduct) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setError(null);
    setFeedback(null);
    setUploading(true);
    try {
      for (const file of files) {
        await uploadProductImage(selectedProduct.id, file, {
          colourSlug: uploadColour || undefined,
          altText: selectedProduct.name,
        });
      }
      setFeedback(`Uploaded ${files.length} photo(s).`);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = async (imageId: string) => {
    if (!selectedProduct) return;
    setError(null);
    await deleteProductImage(selectedProduct.id, imageId);
    setFeedback("Photo removed.");
    await loadProducts();
  };

  const handleSetPrimary = async (imageId: string) => {
    if (!selectedProduct) return;
    setError(null);
    await setPrimaryProductImage(selectedProduct.id, imageId);
    setFeedback("Primary photo updated.");
    await loadProducts();
  };

  return (
    <AdminShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#141414]">
              Clothing Inventory
            </h1>
            <p className="text-xs sm:text-sm text-[#6b7280] mt-0.5">
              Manage your apparel products, pricing, photos, and size availability
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <a
              href={`${storeConfig.apiBaseUrl}/admin/exports/inventory.xlsx`}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white border border-[#e5e7eb] text-xs font-medium text-[#374151] hover:bg-[#f9fafb]"
            >
              <Download className="w-4 h-4" />
              <span>Export Excel</span>
            </a>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#f97316] text-white text-xs font-semibold hover:bg-[#ea580c] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Product</span>
            </Link>
          </div>
        </div>

        {/* Filter Bar (No gender filter — strictly male brand) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "archived")
            }
            className="bg-white border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs text-[#374151] focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="archived">Archived Only</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs text-[#374151] focus:outline-none capitalize"
          >
            <option value="all">All Categories</option>
            <option value="shirts">Shirts</option>
            <option value="trousers">Trousers</option>
            <option value="outerwear">Outerwear</option>
            <option value="hoodies">Hoodies</option>
            <option value="polos">Polos</option>
            <option value="shorts">Shorts</option>
          </select>

          <select
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value)}
            className="bg-white border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs text-[#374151] focus:outline-none"
          >
            <option value="all">All Collections</option>
            <option value="men">Men</option>
            <option value="teens">Teens</option>
            <option value="boys">Boys</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")
            }
            className="bg-white border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs text-[#374151] focus:outline-none"
          >
            <option value="newest">Sort by: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* Main 2-Column Workspace: Grid Left + Product Details Inspector Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Tabs + Search + Visual Product Grid */}
          <div
            className={`${
              selectedProduct ? "lg:col-span-7 xl:col-span-8" : "lg:col-span-12"
            } bg-white border border-[#e5e7eb] rounded-xl p-4 sm:p-5 space-y-4`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e5e7eb] pb-3">
              <div className="flex items-center gap-5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setTab("all")}
                  className={`pb-2 -mb-3.5 border-b-2 transition-colors ${
                    tab === "all"
                      ? "border-[#141414] text-[#141414] font-semibold"
                      : "border-transparent text-[#6b7280]"
                  }`}
                >
                  All Products ({counts.all})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("in_stock")}
                  className={`pb-2 -mb-3.5 border-b-2 transition-colors ${
                    tab === "in_stock"
                      ? "border-[#141414] text-[#141414] font-semibold"
                      : "border-transparent text-[#6b7280]"
                  }`}
                >
                  In Stock ({counts.inStock})
                </button>
                <button
                  type="button"
                  onClick={() => setTab("low_stock")}
                  className={`pb-2 -mb-3.5 border-b-2 transition-colors ${
                    tab === "low_stock"
                      ? "border-[#141414] text-[#141414] font-semibold"
                      : "border-transparent text-[#6b7280]"
                  }`}
                >
                  Low Stock ({counts.lowStock})
                </button>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#9ca3af]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product or SKU..."
                  className="border border-[#e5e7eb] rounded-lg pl-8 pr-3 py-1.5 text-xs w-full sm:w-52 focus:outline-none focus:border-[#141414]"
                />
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-64 bg-[#f3f4f6] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-16 text-center text-sm text-[#6b7280]">
                No products match your filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((p) => {
                  const totalStock = p.variants.reduce((acc, v) => acc + v.stockQuantity, 0);
                  const hasLow = p.variants.some((v) => v.stockQuantity <= 5);
                  const imgUrl =
                    p.images.find((i) => i.isPrimary)?.url ||
                    p.images[0]?.url ||
                    "/images/prod-men-linen-shirt.jpg";
                  const isSelected = p.id === selectedId;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setFeedback(null);
                        setError(null);
                      }}
                      className={`text-left rounded-xl border p-3.5 transition-all bg-white hover:shadow-sm ${
                        isSelected
                          ? "border-[#f97316] ring-1 ring-[#f97316]"
                          : "border-[#e5e7eb] hover:border-[#d1d5db]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        {p.isNewArrival ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#ffedd5] text-[#c2410c]">
                            New Arrival
                          </span>
                        ) : p.isBestSeller ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#15803d]">
                            Best Seller
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e0f2fe] text-[#0369a1]">
                            {p.categoryName}
                          </span>
                        )}
                        {p.isActive === false && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fee2e2] text-[#b91c1c]">
                            Archived
                          </span>
                        )}
                      </div>

                      <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#f9fafb] mb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <p className="text-sm font-semibold text-[#141414] truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[#6b7280] font-mono mt-0.5">
                        {p.productCode}
                      </p>

                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#f3f4f6]">
                        <span className="text-sm font-semibold tabular-nums text-[#141414]">
                          {formatINR(Number(p.basePrice))}
                        </span>
                        <span
                          className={`text-[11px] font-medium tabular-nums ${
                            totalStock === 0
                              ? "text-[#dc2626]"
                              : hasLow
                                ? "text-[#d97706]"
                                : "text-[#16a34a]"
                          }`}
                        >
                          {totalStock === 0
                            ? "Out of Stock (0)"
                            : hasLow
                              ? `Low Stock (${totalStock})`
                              : `In Stock (${totalStock})`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Product Details Inspector */}
          {selectedProduct && (
            <aside className="lg:col-span-5 xl:col-span-4 bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-5 lg:sticky lg:top-20">
              <div className="flex items-start justify-between border-b border-[#e5e7eb] pb-3">
                <div>
                  <p className="text-xs font-semibold text-[#141414]">Product Details</p>
                  <p className="text-[11px] text-[#6b7280] font-mono mt-0.5">
                    {selectedProduct.productCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="p-1 text-[#6b7280] hover:text-[#141414]"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {error && (
                <p className="text-xs text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-lg p-2.5">
                  {error}
                </p>
              )}
              {feedback && (
                <p className="text-xs text-[#15803d] bg-[#f0fdf4] border border-[#bbf7d0] rounded-lg p-2.5">
                  {feedback}
                </p>
              )}

              {/* Photo Gallery + Add / Remove Photo */}
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#f9fafb] border border-[#e5e7eb]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeImageUrl || "/images/prod-men-linen-shirt.jpg"}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {selectedProduct.images.map((img) => (
                    <div
                      key={img.id}
                      className={`relative w-14 h-14 shrink-0 rounded-lg overflow-hidden border cursor-pointer group ${
                        activeImageUrl === img.url
                          ? "border-[#f97316] ring-1 ring-[#f97316]"
                          : "border-[#e5e7eb]"
                      }`}
                      onClick={() => setActiveImageUrl(img.url)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt={img.alt} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          handleRemoveImage(img.id);
                        }}
                        title="Remove photo"
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                      {!img.isPrimary && (
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleSetPrimary(img.id);
                          }}
                          title="Set as primary"
                          className="absolute bottom-0.5 left-0.5 w-4 h-4 rounded-full bg-white/90 text-[#141414] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Star className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={uploadColour}
                    onChange={(e) => setUploadColour(e.target.value)}
                    className="flex-1 border border-[#e5e7eb] rounded-lg px-2.5 py-1.5 text-xs"
                  >
                    <option value="">All Colours</option>
                    {COLOURS.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] text-xs font-medium cursor-pointer hover:bg-[#f3f4f6]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? "Uploading..." : "Add Photo"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadImages}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Editable Form: Name, Description, MRP, Discount Price, All Sizes Stock */}
              <form onSubmit={handleSaveChanges} className="space-y-4">
                <div className="space-y-3 border-t border-[#e5e7eb] pt-4">
                  <p className="text-xs font-semibold text-[#141414]">
                    Description &amp; Pricing
                  </p>
                  <div>
                    <label className="block text-[11px] text-[#6b7280] mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#141414]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#6b7280] mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#141414]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#6b7280] mb-1">
                        MRP Price (₹)
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={editMrp}
                        onChange={(e) => setEditMrp(e.target.value)}
                        className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#141414]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6b7280] mb-1">
                        Discount Price (₹)
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Optional"
                        value={editDiscount}
                        onChange={(e) => setEditDiscount(e.target.value)}
                        className="w-full border border-[#e5e7eb] rounded-lg px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#141414]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-[#374151]">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editActive}
                        onChange={(e) => setEditActive(e.target.checked)}
                      />
                      <span>Active</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editNewArrival}
                        onChange={(e) => setEditNewArrival(e.target.checked)}
                      />
                      <span>New Arrival</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={editBestSeller}
                        onChange={(e) => setEditBestSeller(e.target.checked)}
                      />
                      <span>Best Seller</span>
                    </label>
                  </div>
                </div>

                {/* All Sizes & Variants Stock Editor */}
                <div className="space-y-2.5 border-t border-[#e5e7eb] pt-4">
                  <p className="text-xs font-semibold text-[#141414]">
                    All Sizes &amp; Stock ({selectedProduct.variants.length})
                  </p>
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#f3f4f6] border border-[#e5e7eb] rounded-lg">
                    {selectedProduct.variants.map((v) => (
                      <div
                        key={v.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold">{v.size}</span>
                          <span className="text-[#6b7280]"> · {v.colour.name}</span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={stockDrafts[v.id] ?? v.stockQuantity}
                          onChange={(e) =>
                            setStockDrafts({
                              ...stockDrafts,
                              [v.id]: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-16 border border-[#e5e7eb] rounded px-2 py-1 text-xs text-right tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-lg bg-[#f97316] text-white text-xs font-semibold hover:bg-[#ea580c] transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving Changes..." : "Save Changes"}
                </button>
              </form>
            </aside>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
