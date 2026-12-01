export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calcDiscountPercent(
  sellingPrice: number,
  originalPrice?: number | null
): number | null {
  if (!originalPrice || originalPrice <= sellingPrice) return null;
  return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
}

export function normalizeWhatsAppDigits(rawPhone: string): string {
  return rawPhone.replace(/\D/g, "");
}
