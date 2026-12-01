import { CATEGORIES, COLOURS, EDITORIAL_COLLECTIONS, MOCK_PRODUCTS } from "@/lib/mock-catalog";
import { apiFetch } from "@/services/api-client";
import type {
  Category,
  ColourOption,
  EditorialCollection,
  GenderGroup,
  PaginatedProducts,
  Product,
  ProductFilterParams,
} from "@/types/storefront";

export interface CheckoutPayload {
  idempotencyKey: string;
  customerName: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingAddressLine2?: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  deliveryInstructions?: string;
  items: { variantId: string; quantity: number }[];
}

export interface OrderResponse {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingAddressLine2?: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  subtotalAmount: number | string;
  discountAmount: number | string;
  shippingAmount: number | string;
  totalAmount: number | string;
  whatsappUrl: string;
  whatsappMessage: string;
  createdAt: string;
  items: {
    id: string;
    productCode: string;
    productName: string;
    size: string;
    colour: string;
    sku: string;
    unitPrice: number | string;
    quantity: number;
    lineTotal: number | string;
  }[];
}

// ---------------------------------------------------------------------------
// Live Backend API functions (with graceful fallback to local mock catalog)
// ---------------------------------------------------------------------------
export async function fetchProducts(
  params: ProductFilterParams = {}
): Promise<PaginatedProducts> {
  const qs = new URLSearchParams();
  if (params.genderGroup) qs.set("genderGroup", params.genderGroup);
  if (params.category && params.category !== "all") qs.set("category", params.category);
  if (params.size) qs.set("size", params.size);
  if (params.colour) qs.set("colour", params.colour);
  if (typeof params.minPrice === "number") qs.set("minPrice", String(params.minPrice));
  if (typeof params.maxPrice === "number") qs.set("maxPrice", String(params.maxPrice));
  if (params.search?.trim()) qs.set("search", params.search.trim());
  if (params.isNewArrival) qs.set("isNewArrival", "true");
  if (params.isBestSeller) qs.set("isBestSeller", "true");
  if (params.sort) qs.set("sort", params.sort);
  if (params.page) qs.set("page", String(params.page));
  if (params.pageSize) qs.set("pageSize", String(params.pageSize));

  try {
    return await apiFetch<PaginatedProducts>(`/products?${qs.toString()}`, {
      cache: "no-store",
    });
  } catch {
    return getProducts(params);
  }
}

export async function fetchProductBySlug(slug: string): Promise<Product | undefined> {
  try {
    return await apiFetch<Product>(`/products/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
  } catch {
    return getProductBySlug(slug);
  }
}

export async function fetchCategories(genderGroup?: GenderGroup): Promise<Category[]> {
  try {
    const qs = genderGroup ? `?gender_group=${genderGroup}` : "";
    return await apiFetch<Category[]>(`/categories${qs}`, { cache: "no-store" });
  } catch {
    return getCategories(genderGroup);
  }
}

export async function submitCheckoutOrder(
  payload: CheckoutPayload
): Promise<OrderResponse> {
  return apiFetch<OrderResponse>("/orders/checkout", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ---------------------------------------------------------------------------
// Synchronous local catalog helpers (used as offline/static fallback)
// ---------------------------------------------------------------------------
export function getCategories(genderGroup?: GenderGroup): Category[] {
  if (!genderGroup) return CATEGORIES;
  return CATEGORIES.filter((cat) => cat.genderGroup === genderGroup);
}

export function getHomepageData(): {
  categories: Category[];
  collections: EditorialCollection[];
  newArrivals: Product[];
  bestSellers: Product[];
} {
  return {
    categories: CATEGORIES,
    collections: EDITORIAL_COLLECTIONS,
    newArrivals: MOCK_PRODUCTS.filter((p) => p.isNewArrival).slice(0, 4),
    bestSellers: MOCK_PRODUCTS.filter((p) => p.isBestSeller)
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, 4),
  };
}

export function getFilterOptions(genderGroup?: GenderGroup): {
  sizes: string[];
  colours: ColourOption[];
  subcategories: { name: string; slug: string }[];
  minPrice: number;
  maxPrice: number;
} {
  const scoped = genderGroup
    ? MOCK_PRODUCTS.filter((p) => p.genderGroup === genderGroup)
    : MOCK_PRODUCTS;

  const sizeSet = new Set<string>();
  const colourMap = new Map<string, ColourOption>();
  const subcatMap = new Map<string, string>();
  let minPrice = Infinity;
  let maxPrice = 0;

  for (const product of scoped) {
    product.availableSizes.forEach((s) => sizeSet.add(s));
    product.availableColours.forEach((c) => colourMap.set(c.slug, c));
    subcatMap.set(product.categorySlug, product.categoryName);
    if (product.basePrice < minPrice) minPrice = product.basePrice;
    if (product.basePrice > maxPrice) maxPrice = product.basePrice;
  }

  return {
    sizes: Array.from(sizeSet),
    colours: Array.from(colourMap.values()),
    subcategories: Array.from(subcatMap.entries()).map(([slug, name]) => ({
      slug,
      name,
    })),
    minPrice: Number.isFinite(minPrice) ? minPrice : 0,
    maxPrice: maxPrice || 5000,
  };
}

export function getProducts(params: ProductFilterParams = {}): PaginatedProducts {
  const {
    genderGroup,
    category,
    size,
    colour,
    minPrice,
    maxPrice,
    search,
    isNewArrival,
    isBestSeller,
    sort = "newest",
    page = 1,
    pageSize = 12,
  } = params;

  let filtered = [...MOCK_PRODUCTS];

  if (genderGroup) {
    filtered = filtered.filter((p) => p.genderGroup === genderGroup);
  }

  if (category && category !== "all") {
    filtered = filtered.filter((p) => p.categorySlug === category);
  }

  if (isNewArrival) {
    filtered = filtered.filter((p) => p.isNewArrival);
  }

  if (isBestSeller) {
    filtered = filtered.filter((p) => p.isBestSeller);
  }

  if (size) {
    filtered = filtered.filter((p) =>
      p.variants.some((v) => v.size === size && v.stockQuantity > 0)
    );
  }

  if (colour) {
    filtered = filtered.filter((p) =>
      p.availableColours.some((c) => c.slug === colour)
    );
  }

  if (typeof minPrice === "number") {
    filtered = filtered.filter((p) => p.basePrice >= minPrice);
  }

  if (typeof maxPrice === "number") {
    filtered = filtered.filter((p) => p.basePrice <= maxPrice);
  }

  if (search && search.trim().length > 0) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.genderGroup.toLowerCase().includes(q)
    );
  }

  switch (sort) {
    case "price_asc":
      filtered.sort((a, b) => a.basePrice - b.basePrice);
      break;
    case "price_desc":
      filtered.sort((a, b) => b.basePrice - a.basePrice);
      break;
    case "popularity":
      filtered.sort((a, b) => b.popularityScore - a.popularityScore);
      break;
    case "newest":
    default:
      filtered.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug);
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const sameGroup = MOCK_PRODUCTS.filter(
    (p) => p.id !== product.id && p.genderGroup === product.genderGroup
  );
  const others = MOCK_PRODUCTS.filter(
    (p) => p.id !== product.id && p.genderGroup !== product.genderGroup
  );
  return [...sameGroup, ...others].slice(0, limit);
}

export function getAllColours(): ColourOption[] {
  return Object.values(COLOURS);
}
