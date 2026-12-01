"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Upload } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { createAdminProduct, uploadProductImage } from "@/services/admin";
import { ApiError } from "@/services/api-client";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "13-14Y", "15-16Y", "6-7Y", "8-9Y", "10-11Y"];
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
const CATEGORIES = ["shirts", "trousers", "outerwear", "hoodies", "polos", "shorts"];

interface VariantDraft {
  sizeCode: string;
  colourSlug: string;
  initialStock: number;
}

interface PendingImage {
  file: File;
  previewUrl: string;
  colourSlug: string;
  isPrimary: boolean;
}

export default function AdminNewProductPage() {
  const router = useRouter();
  const [productCode, setProductCode] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [genderGroup, setGenderGroup] = useState<"men" | "teens" | "boys">("men");
  const [categorySlug, setCategorySlug] = useState("shirts");
  const [shortTagline, setShortTagline] = useState("");
  const [description, setDescription] = useState("");
  const [fabricInfo, setFabricInfo] = useState("");
  const [fitType, setFitType] = useState("Regular Tailored Fit");
  const [careInstructions, setCareInstructions] = useState("");
  const [basePrice, setBasePrice] = useState("1999");
  const [discountPrice, setDiscountPrice] = useState("");
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);

  const [variants, setVariants] = useState<VariantDraft[]>([
    { sizeCode: "M", colourSlug: "ivory-sand", initialStock: 10 },
  ]);
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
    if (!productCode) {
      const dept = genderGroup === "men" ? "MN" : genderGroup === "teens" ? "TN" : "BY";
      const cat = categorySlug.slice(0, 2).toUpperCase();
      const num = Math.floor(100 + Math.random() * 900);
      setProductCode(`FSP-${dept}-${cat}-${num}`);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const additions: PendingImage[] = files.map((file, idx) => ({
      file,
      previewUrl: URL.createObjectURL(file),
      colourSlug: "",
      isPrimary: pendingImages.length === 0 && idx === 0,
    }));
    setPendingImages((prev) => [...prev, ...additions]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await createAdminProduct({
        productCode: productCode.trim(),
        name: name.trim(),
        slug: slug.trim(),
        categorySlug,
        genderGroup,
        shortTagline: shortTagline.trim(),
        description: description.trim(),
        fabricInfo: fabricInfo.trim(),
        fitType: fitType.trim(),
        careInstructions: careInstructions.trim(),
        basePrice: Number(basePrice),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        isNewArrival,
        isBestSeller,
        isFeatured,
        variants,
      });

      for (const img of pendingImages) {
        await uploadProductImage(created.id, img.file, {
          colourSlug: img.colourSlug || undefined,
          altText: created.name,
          isPrimary: img.isPrimary,
        });
      }

      router.push("/admin/inventory");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to create product.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell>
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
              Catalog Management
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-normal mt-1">
              Create Product
            </h1>
          </div>
          <Link
            href="/admin/inventory"
            className="text-xs uppercase tracking-[0.14em] underline"
          >
            &larr; Back to Inventory
          </Link>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-[var(--accent-danger)] bg-[#fdf2f2] border border-[#f5c2c2] p-3"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-2 border-b border-[var(--border-hairline)]">
              Basic Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Product Code (SKU prefix) *
                </label>
                <input
                  type="text"
                  required
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="FSP-MN-SH-199"
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Department *
                </label>
                <select
                  value={genderGroup}
                  onChange={(e) =>
                    setGenderGroup(e.target.value as "men" | "teens" | "boys")
                  }
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                >
                  <option value="men">Men</option>
                  <option value="teens">Teens</option>
                  <option value="boys">Boys</option>
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Category *
                </label>
                <select
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm capitalize"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  MRP / Base Price (₹) *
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
                  Sale / Discount Price (₹, optional)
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
                Short Tagline
              </label>
              <input
                type="text"
                value={shortTagline}
                onChange={(e) => setShortTagline(e.target.value)}
                placeholder="100% Pure Cotton · Tailored Fit"
                className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
              />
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Fabric Info
                </label>
                <input
                  type="text"
                  value={fabricInfo}
                  onChange={(e) => setFabricInfo(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Fit Type
                </label>
                <input
                  type="text"
                  value={fitType}
                  onChange={(e) => setFitType(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.12em] mb-1">
                  Care Instructions
                </label>
                <input
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="w-full border border-[var(--border-hairline)] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-xs">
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
          </div>

          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
              <h2 className="text-xs uppercase tracking-[0.16em] font-semibold">
                Variants &amp; Initial Stock
              </h2>
              <button
                type="button"
                onClick={() =>
                  setVariants((v) => [
                    ...v,
                    { sizeCode: "L", colourSlug: "charcoal", initialStock: 10 },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Variant</span>
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-4 gap-3 items-center">
                  <select
                    value={v.sizeCode}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, sizeCode: e.target.value };
                      setVariants(next);
                    }}
                    className="border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                  >
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <select
                    value={v.colourSlug}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, colourSlug: e.target.value };
                      setVariants(next);
                    }}
                    className="border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                  >
                    {COLOURS.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={v.initialStock}
                    onChange={(e) => {
                      const next = [...variants];
                      next[idx] = { ...v, initialStock: Number(e.target.value) };
                      setVariants(next);
                    }}
                    className="border border-[var(--border-hairline)] px-2.5 py-2 text-xs"
                    placeholder="Stock"
                  />
                  <button
                    type="button"
                    disabled={variants.length <= 1}
                    onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                    className="text-xs text-[var(--accent-danger)] disabled:opacity-30 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold pb-2 border-b border-[var(--border-hairline)]">
              Product Images (JPEG / PNG / WebP, max 5 MB)
            </h2>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.12em] cursor-pointer hover:border-[var(--ink-primary)]">
              <Upload className="w-3.5 h-3.5" />
              <span>Select Images</span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>

            {pendingImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                {pendingImages.map((img, idx) => (
                  <div
                    key={idx}
                    className="border border-[var(--border-hairline)] p-2 space-y-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.previewUrl}
                      alt="Preview"
                      className="w-full h-36 object-cover"
                    />
                    <select
                      value={img.colourSlug}
                      onChange={(e) => {
                        const next = [...pendingImages];
                        next[idx] = { ...img, colourSlug: e.target.value };
                        setPendingImages(next);
                      }}
                      className="w-full border border-[var(--border-hairline)] px-2 py-1 text-xs"
                    >
                      <option value="">All Colours</option>
                      {COLOURS.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center justify-between text-xs">
                      <label className="inline-flex items-center gap-1">
                        <input
                          type="radio"
                          name="primaryImg"
                          checked={img.isPrimary}
                          onChange={() =>
                            setPendingImages(
                              pendingImages.map((item, i) => ({
                                ...item,
                                isPrimary: i === idx,
                              }))
                            )
                          }
                        />
                        <span>Primary</span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingImages(pendingImages.filter((_, i) => i !== idx))
                        }
                        className="text-[var(--accent-danger)]"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3.5 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.16em] font-semibold disabled:opacity-50"
          >
            {saving ? "Creating Product..." : "Create Product"}
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
