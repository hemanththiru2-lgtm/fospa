import type { MetadataRoute } from "next";
import { storeConfig } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const base = storeConfig.siteUrl.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
