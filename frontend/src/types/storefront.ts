export type GenderGroup = "men" | "teens" | "boys";

export type ProductSortOption =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "popularity";

export interface Category {
  id: string;
  name: string;
  slug: string;
  genderGroup: GenderGroup;
  description: string;
  imageUrl: string;
  subcategories: { name: string; slug: string }[];
}

export interface ColourOption {
  id: string;
  name: string;
  slug: string;
  hexCode: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  colourSlug?: string;
  isPrimary?: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  colour: ColourOption;
  stockQuantity: number;
  priceOverride?: number | null;
}

export interface SizeGuideRow {
  size: string;
  chestInches: string;
  shoulderInches: string;
  lengthInches: string;
}

export interface Product {
  id: string;
  productCode: string;
  name: string;
  slug: string;
  genderGroup: GenderGroup;
  categorySlug: string;
  categoryName: string;
  shortTagline: string;
  description: string;
  fabricInfo: string;
  fitType: string;
  careInstructions: string;
  basePrice: number;
  originalPrice?: number | null;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  popularityScore: number;
  createdAt: string;
  images: ProductImage[];
  availableSizes: string[];
  availableColours: ColourOption[];
  variants: ProductVariant[];
  sizeGuide: SizeGuideRow[];
}

export interface ProductFilterParams {
  genderGroup?: GenderGroup;
  category?: string;
  size?: string;
  colour?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CartItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productCode: string;
  productName: string;
  genderGroup: GenderGroup;
  imageUrl: string;
  size: string;
  colour: ColourOption;
  unitPrice: number;
  originalPrice?: number | null;
  quantity: number;
  maxStock: number;
}

export interface EditorialCollection {
  id: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  href: string;
  imageUrl: string;
}
