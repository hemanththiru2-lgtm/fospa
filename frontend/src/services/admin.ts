import { apiFetch } from "@/services/api-client";
import type { OrderResponse } from "@/services/catalog";
import type { PaginatedProducts, Product } from "@/types/storefront";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  lastLoginAt?: string | null;
}

export interface InventoryItem {
  variantId: string;
  sku: string;
  productName: string;
  size: string;
  colour: string;
  stockQuantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: string;
}

export interface DashboardOverview {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  verifiedRevenue: string | number;
  lowStockItems: InventoryItem[];
  recentOrders: OrderResponse[];
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  desktopImageUrl: string;
  mobileImageUrl?: string | null;
  placement: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CreateProductInput {
  productCode: string;
  name: string;
  slug: string;
  categorySlug: string;
  genderGroup: "men" | "teens" | "boys";
  shortTagline?: string;
  description?: string;
  fabricInfo?: string;
  fitType?: string;
  careInstructions?: string;
  basePrice: number;
  discountPrice?: number | null;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
  images?: {
    imageUrl: string;
    altText?: string;
    colourSlug?: string;
    displayOrder?: number;
    isPrimary?: boolean;
  }[];
  variants?: {
    sizeCode: string;
    colourSlug: string;
    initialStock: number;
  }[];
}

export async function adminLogin(
  email: string,
  password: string
): Promise<{ accessToken: string; admin: AdminUser }> {
  return apiFetch("/admin/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function adminLogout(): Promise<void> {
  await apiFetch("/admin/auth/logout", { method: "POST" });
}

export async function fetchAdminMe(): Promise<AdminUser> {
  return apiFetch("/admin/auth/me", { cache: "no-store" });
}

export async function updateAdminProfile(payload: {
  email?: string;
  fullName?: string;
}): Promise<AdminUser> {
  return apiFetch("/admin/auth/me", {
    method: "PATCH",
    body: JSON.stringify({
      email: payload.email,
      full_name: payload.fullName,
    }),
  });
}

export async function fetchDashboardOverview(): Promise<DashboardOverview> {
  return apiFetch("/admin/dashboard/overview", { cache: "no-store" });
}

export async function fetchAdminProducts(
  page = 1,
  search = ""
): Promise<PaginatedProducts> {
  const qs = new URLSearchParams({ page: String(page), page_size: "50" });
  if (search.trim()) qs.set("search", search.trim());
  return apiFetch(`/admin/products?${qs.toString()}`, { cache: "no-store" });
}

export async function fetchAdminProduct(productId: string): Promise<Product & { isActive?: boolean }> {
  return apiFetch(`/admin/products/${productId}`, { cache: "no-store" });
}

export async function createAdminProduct(
  payload: CreateProductInput
): Promise<Product> {
  return apiFetch("/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateAdminProduct(
  productId: string,
  payload: Partial<{
    name: string;
    description: string;
    basePrice: number;
    discountPrice: number | null;
    isActive: boolean;
    isFeatured: boolean;
    isNewArrival: boolean;
    isBestSeller: boolean;
  }>
): Promise<Product> {
  return apiFetch(`/admin/products/${productId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function archiveAdminProduct(productId: string): Promise<void> {
  await apiFetch(`/admin/products/${productId}`, { method: "DELETE" });
}

export async function uploadProductImage(
  productId: string,
  file: File,
  options?: { colourSlug?: string; altText?: string; isPrimary?: boolean }
): Promise<{
  id: string;
  url: string;
  publicId: string;
  alt: string;
  colourSlug?: string | null;
  isPrimary: boolean;
}> {
  const form = new FormData();
  form.append("file", file);
  if (options?.colourSlug) form.append("colour_slug", options.colourSlug);
  if (options?.altText) form.append("alt_text", options.altText);
  if (options?.isPrimary) form.append("is_primary", "true");

  const baseUrl = (
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"
  ).replace(/\/+$/, "");
  const res = await fetch(`${baseUrl}/admin/products/${productId}/images`, {
    method: "POST",
    body: form,
    credentials: "include",
  });
  if (!res.ok) {
    let detail = `Upload failed (${res.status})`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function setPrimaryProductImage(
  productId: string,
  imageId: string
): Promise<void> {
  await apiFetch(`/admin/products/${productId}/images/${imageId}/primary`, {
    method: "PATCH",
  });
}

export async function deleteProductImage(
  productId: string,
  imageId: string
): Promise<void> {
  await apiFetch(`/admin/products/${productId}/images/${imageId}`, {
    method: "DELETE",
  });
}

export async function fetchAllInventory(): Promise<InventoryItem[]> {
  return apiFetch("/admin/inventory", { cache: "no-store" });
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiFetch("/admin/auth/change-password", {
    method: "POST",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
}

export async function fetchLowStockInventory(): Promise<InventoryItem[]> {
  return apiFetch("/admin/inventory/low-stock", { cache: "no-store" });
}

export async function adjustVariantInventory(
  variantId: string,
  stockQuantity: number,
  lowStockThreshold?: number
): Promise<InventoryItem> {
  return apiFetch(`/admin/inventory/${variantId}`, {
    method: "PATCH",
    body: JSON.stringify({ stockQuantity, lowStockThreshold }),
  });
}

export async function fetchAdminOrders(params?: {
  search?: string;
  orderStatus?: string;
  paymentStatus?: string;
}): Promise<OrderResponse[]> {
  const qs = new URLSearchParams({ page_size: "50" });
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  if (params?.orderStatus) qs.set("order_status", params.orderStatus);
  if (params?.paymentStatus) qs.set("payment_status", params.paymentStatus);
  return apiFetch(`/admin/orders?${qs.toString()}`, { cache: "no-store" });
}

export async function updateAdminOrderStatus(
  orderId: string,
  orderStatus: string,
  adminNotes?: string
): Promise<OrderResponse> {
  return apiFetch(`/admin/orders/${orderId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ orderStatus, adminNotes }),
  });
}

export async function recordOrderPayment(
  orderId: string,
  payload: {
    amount: number;
    paymentMethod: string;
    transactionReference?: string;
    notes?: string;
  }
): Promise<void> {
  await apiFetch(`/admin/orders/${orderId}/payments`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminSettings(): Promise<Record<string, Record<string, unknown>>> {
  return apiFetch("/admin/settings", { cache: "no-store" });
}

export async function updateAdminSetting(
  key: string,
  valueJson: Record<string, unknown>
): Promise<void> {
  await apiFetch(`/admin/settings/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: JSON.stringify({ valueJson }),
  });
}

export async function fetchAdminBanners(): Promise<BannerItem[]> {
  return apiFetch("/admin/banners", { cache: "no-store" });
}

export async function updateAdminBanner(
  bannerId: string,
  payload: Partial<BannerItem>
): Promise<BannerItem> {
  return apiFetch(`/admin/banners/${bannerId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
