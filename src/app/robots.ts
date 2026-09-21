import type { MetadataRoute } from "next";
import { getMarketPublicUrl } from "@/lib/market/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: [
      `${getMarketPublicUrl("intl")}/sitemap.xml`,
      `${getMarketPublicUrl("jp")}/sitemap.xml`,
    ],
  };
}
