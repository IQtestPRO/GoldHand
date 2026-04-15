import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/server/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api", "/dashboard", "/ai-committee", "/trades", "/strategy-lab", "/risk-control", "/connectors", "/settings", "/audit-log"]
      }
    ],
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
    host: siteUrl.origin
  };
}
