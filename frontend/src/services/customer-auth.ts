import { apiFetch } from "@/services/api-client";
import type { OrderResponse } from "@/services/catalog";

export interface CustomerUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string | null;
  dob?: string | null;
  anniversary?: string | null;
  gender?: string | null;
  redirectTo?: string;
}

export interface CustomerAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  landmark?: string | null;
}

export interface TrackOrderStatus {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number | string;
  createdAt: string;
}

export async function registerCustomer(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<CustomerUser> {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginCustomer(
  email: string,
  password: string
): Promise<CustomerUser> {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function logoutCustomer(): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" });
}

export async function fetchCustomerMe(): Promise<CustomerUser> {
  return apiFetch("/auth/me", { cache: "no-store" });
}

export async function updateCustomerMe(payload: {
  fullName?: string;
  phone?: string;
  dob?: string;
  anniversary?: string;
  gender?: string;
}): Promise<CustomerUser> {
  return apiFetch("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function fetchCustomerAddresses(): Promise<CustomerAddress[]> {
  return apiFetch("/auth/addresses", { cache: "no-store" });
}

export async function createCustomerAddress(payload: {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
}): Promise<CustomerAddress> {
  return apiFetch("/auth/addresses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteCustomerAddress(addressId: string): Promise<void> {
  await apiFetch(`/auth/addresses/${addressId}`, { method: "DELETE" });
}

export async function fetchCustomerOrders(): Promise<OrderResponse[]> {
  return apiFetch("/auth/orders", { cache: "no-store" });
}

export async function trackOrderStatus(
  orderNumber: string,
  phone: string
): Promise<TrackOrderStatus> {
  const qs = new URLSearchParams({ phone: phone.trim() });
  return apiFetch(
    `/orders/${encodeURIComponent(orderNumber.trim())}/status?${qs.toString()}`,
    { cache: "no-store" }
  );
}
