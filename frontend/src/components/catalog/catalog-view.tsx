"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { fetchProducts, getFilterOptions, getProducts } from "@/services/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import type { GenderGroup, PaginatedProducts, ProductSortOption } from "@/types/storefront";

interface CatalogViewProps {
  title: string;
  eyebrow: string;
  description: string;
  lockedGender?: GenderGroup;
  lockedNewArrival?: boolean;
}

const PRICE_RANGES = [
  { id: "all", label: "All Prices", min: undefined, max: undefined },
  { id: "under-1200", label: "Under ₹1,200", min: undefined, max: 1199 },
  { id: "1200-2000", label: "₹1,200 – ₹2,000", min: 1200, max: 2000 },
  { id: "above-2000", label: "Above ₹2,000", min: 2001, max: undefined },
] as const;

export function CatalogView(props: CatalogViewProps) {
  const searchParams = useSearchParams();
  const urlKey = [
    props.lockedGender ?? "",
    searchParams.get("gender") ?? "",
    searchParams.get("category") ?? "",
    searchParams.get("search") ?? "",
    searchParams.get("sort") ?? "",
    searchParams.get("new") ?? "",
  ].join("|");

  return (
    <CatalogInner
      key={urlKey}
      {...props}
      initialCategory={searchParams.get("category") || "all"}
      initialSearch={searchParams.get("search") || ""}
      initialSort={(searchParams.get("sort") as ProductSortOption) || "newest"}
      initialGenderParam={
        (searchParams.get("gender") as GenderGroup | null) || undefined
      }
      initialNewParam={searchParams.get("new") === "true"}
      hasUrlParams={searchParams.toString().length > 0}
    />
  );
}

interface CatalogInnerProps extends CatalogViewProps {
  initialCategory: string;
  initialSearch: string;
  initialSort: ProductSortOption;
  initialGenderParam?: GenderGroup;
  initialNewParam: boolean;
  hasUrlParams: boolean;
}

function CatalogInner({
  title,
  eyebrow,
  description,
  lockedGender,
  lockedNewArrival = false,
  initialCategory,
  initialSearch,
  initialSort,
  initialGenderParam,
  initialNewParam,
  hasUrlParams,
}: CatalogInnerProps) {
  const router = useRouter();

  const [selectedGender, setSelectedGender] = useState<GenderGroup | undefined>(
    lockedGender ?? initialGenderParam
  );
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColour, setSelectedColour] = useState<string>("");
  const [priceRangeId, setPriceRangeId] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<ProductSortOption>(initialSort);
  const [page, setPage] = useState<number>(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filterOptions = useMemo(
    () => getFilterOptions(lockedGender ?? selectedGender),
    [lockedGender, selectedGender]
  );

  const activePriceRange =
    PRICE_RANGES.find((r) => r.id === priceRangeId) ?? PRICE_RANGES[0];

  const fallbackPaginated = useMemo(
    () =>
      getProducts({
        genderGroup: lockedGender ?? selectedGender,
        category: selectedCategory,
        size: selectedSize || undefined,
        colour: selectedColour || undefined,
        minPrice: activePriceRange.min,
        maxPrice: activePriceRange.max,
        search: searchTerm || undefined,
        isNewArrival: lockedNewArrival || initialNewParam || undefined,
        sort: sortBy,
        page,
        pageSize: 8,
      }),
    [
      lockedGender,
      selectedGender,
      selectedCategory,
      selectedSize,
      selectedColour,
      activePriceRange,
      searchTerm,
      lockedNewArrival,
      initialNewParam,
      sortBy,
      page,
    ]
  );

  const [livePaginated, setLivePaginated] = useState<PaginatedProducts | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProducts({
      genderGroup: lockedGender ?? selectedGender,
      category: selectedCategory,
      size: selectedSize || undefined,
      colour: selectedColour || undefined,
      minPrice: activePriceRange.min,
      maxPrice: activePriceRange.max,
      search: searchTerm || undefined,
      isNewArrival: lockedNewArrival || initialNewParam || undefined,
      sort: sortBy,
      page,
      pageSize: 8,
    }).then((res) => {
      if (!cancelled) setLivePaginated(res);
    });
    return () => {
      cancelled = true;
    };
  }, [
    lockedGender,
    selectedGender,
    selectedCategory,
    selectedSize,
    selectedColour,
    activePriceRange,
    searchTerm,
    lockedNewArrival,
    initialNewParam,
    sortBy,
    page,
  ]);

  const paginated = livePaginated ?? fallbackPaginated;

  const hasActiveFilters =
    (!lockedGender && Boolean(selectedGender)) ||
    selectedCategory !== "all" ||
    Boolean(selectedSize) ||
    Boolean(selectedColour) ||
    priceRangeId !== "all" ||
    Boolean(searchTerm);

  const clearFilters = () => {
    if (!lockedGender) setSelectedGender(undefined);
    setSelectedCategory("all");
    setSelectedSize("");
    setSelectedColour("");
    setPriceRangeId("all");
    setSearchTerm("");
    setPage(1);
    if (hasUrlParams) {
      router.replace(window.location.pathname);
    }
  };

  const renderFilterSections = () => (
    <div className="space-y-7">
      {!lockedGender && (
        <div className="space-y-3">
          <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-primary)]">
            Department
          </h3>
          <div className="flex flex-wrap gap-2">
            {(["all", "men", "teens", "boys"] as const).map((group) => {
              const active =
                group === "all" ? !selectedGender : selectedGender === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => {
                    setSelectedGender(group === "all" ? undefined : group);
                    setSelectedCategory("all");
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs uppercase tracking-[0.12em] border transition-colors ${active
                      ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] border-[var(--ink-primary)]"
                      : "border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]"
                    }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category */}
      <div className="space-y-3">
        <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-primary)]">
          Category
        </h3>
        <div className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setPage(1);
            }}
            className={`text-sm ${selectedCategory === "all"
                ? "font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
          >
            All Categories
          </button>
          {filterOptions.subcategories.map((sub) => (
            <button
              key={sub.slug}
              type="button"
              onClick={() => {
                setSelectedCategory(sub.slug);
                setPage(1);
              }}
              className={`text-sm ${selectedCategory === sub.slug
                  ? "font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
            >
              {sub.name}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-3">
        <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-primary)]">
          Size
        </h3>
        <div className="flex flex-wrap gap-2">
          {filterOptions.sizes.map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setSelectedSize(active ? "" : size);
                  setPage(1);
                }}
                className={`min-w-[44px] px-2.5 py-1.5 text-xs border transition-colors ${active
                    ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)] border-[var(--ink-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]"
                  }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Colour */}
      <div className="space-y-3">
        <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-primary)]">
          Colour
        </h3>
        <div className="flex flex-col gap-2">
          {filterOptions.colours.map((colour) => {
            const active = selectedColour === colour.slug;
            return (
              <button
                key={colour.slug}
                type="button"
                onClick={() => {
                  setSelectedColour(active ? "" : colour.slug);
                  setPage(1);
                }}
                className={`flex items-center gap-2.5 text-sm text-left ${active
                    ? "font-semibold text-[var(--ink-primary)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border ${active ? "ring-1 ring-offset-2 ring-[var(--ink-primary)]" : "border-black/20"
                    }`}
                  style={{ backgroundColor: colour.hexCode }}
                />
                <span>{colour.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div className="space-y-3">
        <h3 className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[var(--ink-primary)]">
          Price
        </h3>
        <div className="flex flex-col items-start gap-2">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.id}
              type="button"
              onClick={() => {
                setPriceRangeId(range.id);
                setPage(1);
              }}
              className={`text-sm ${priceRangeId === range.id
                  ? "font-semibold text-[var(--ink-primary)] underline underline-offset-4"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Page Header */}
      <div className="pb-8 border-b border-[var(--border-hairline)] space-y-2">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
          {eyebrow}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal text-[var(--ink-primary)]">
          {title}
        </h1>
        <p className="text-sm sm:text-base text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
          {description}
        </p>
      </div>

      {/* Toolbar: Search, Mobile Filter Trigger, Count & Sort */}
      <div className="py-4 sm:py-5 border-b border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
          <div className="relative flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 sm:py-1.5 w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] mr-2 shrink-0" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by keyword or code..."
              aria-label="Filter products by keyword"
              className="w-full text-xs bg-transparent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-start gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs uppercase tracking-[0.14em]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              {paginated.total} {paginated.total === 1 ? "garment" : "garments"}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs underline underline-offset-4 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                Reset all
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <label
            htmlFor="catalog-sort"
            className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]"
          >
            Sort
          </label>
          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as ProductSortOption);
              setPage(1);
            }}
            className="text-xs border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 focus:outline-none focus:border-[var(--ink-primary)]"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popularity">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 pr-4">
          {renderFilterSections()}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {paginated.items.length === 0 ? (
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 px-6 text-center space-y-4">
              <p className="font-display text-2xl text-[var(--ink-primary)]">
                No garments match your selection
              </p>
              <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
                Try clearing one or more active filters or searching with a broader term.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-6 py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em] font-medium hover:opacity-90"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-6">
                {paginated.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {paginated.totalPages > 1 && (
                <div className="mt-12 pt-6 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <button
                    type="button"
                    disabled={paginated.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.12em] disabled:opacity-40 hover:border-[var(--ink-primary)]"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
                    Page {paginated.page} of {paginated.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={paginated.page >= paginated.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(paginated.totalPages, p + 1))
                    }
                    className="px-4 py-2 border border-[var(--border-hairline)] text-xs uppercase tracking-[0.12em] disabled:opacity-40 hover:border-[var(--ink-primary)]"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-[85%] max-w-sm bg-[var(--bg-canvas)] h-full flex flex-col">
            <div className="px-5 h-14 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.16em] font-semibold">
                Filter Garments
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-2 -mr-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {renderFilterSections()}
            </div>
            <div className="p-5 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-3 bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={clearFilters}
                className="py-3 border border-[var(--ink-primary)] text-xs uppercase tracking-[0.14em]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="py-3 bg-[var(--ink-primary)] text-[var(--bg-canvas)] text-xs uppercase tracking-[0.14em]"
              >
                Show {paginated.total}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
