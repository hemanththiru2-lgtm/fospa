const parseList = (value: string | undefined, fallback: string[]): string[] => {
  if (!value) return fallback;
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : fallback;
};

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const storeConfig = {
  appName: process.env.NEXT_PUBLIC_APP_NAME || "FOSPA",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1",
  currencyCode: process.env.NEXT_PUBLIC_CURRENCY_CODE || "INR",
  currencySymbol: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₹",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "+910000000000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example-fospa.com",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 00000 00000",
  businessAddress:
    process.env.NEXT_PUBLIC_BUSINESS_ADDRESS ||
    "Address Line 1, Apparel Manufacturing Hub, City, State - 000000, India",
  instagramHandle: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE || "@fospa.official",
  shipping: {
    flatFee: parseNumber(process.env.NEXT_PUBLIC_FLAT_SHIPPING_FEE, 99),
    freeThreshold: parseNumber(process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD, 1499),
    isPlaceholderPolicy: true,
  },
  sizeScales: {
    men: parseList(process.env.NEXT_PUBLIC_MEN_SIZE_SCALE, ["S", "M", "L", "XL", "XXL"]),
    teens: parseList(process.env.NEXT_PUBLIC_TEENS_SIZE_SCALE, [
      "XS",
      "S",
      "M",
      "L",
      "13-14Y",
      "15-16Y",
    ]),
    boys: parseList(process.env.NEXT_PUBLIC_BOYS_SIZE_SCALE, [
      "4-5Y",
      "6-7Y",
      "8-9Y",
      "10-11Y",
      "12-13Y",
    ]),
  },
  announcementMessages: [
    "New Season Arrivals — Tailored Men's, Teens' & Boys' Essentials",
    "Direct from Our Atelier · Easy Order Confirmation on WhatsApp",
  ],
} as const;
