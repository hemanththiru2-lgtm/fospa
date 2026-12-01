import type { MetadataRoute } from "next";
import { storeConfig } from "@/lib/config";
import { MOCK_PRODUCTS } from "@/lib/mock-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = storeConfig.siteUrl.replace(/\/+$/, "");
  const staticRoutes = [
    "",
    "/men",
    "/teens",
    "/boys",
    "/new-arrivals",
    "/shop",
    "/contact",
    "/policies/shipping",
    "/policies/returns",
    "/policies/privacy",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
  }));

  const productRoutes = MOCK_PRODUCTS.map((p) => ({
    url: `${base}/products/${p.slug}`,
    lastModified: new Date(p.createdAt),
  }));

  return [...staticRoutes, ...productRoutes];
}
