import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getMarketPublicUrl } from "@/lib/market/config";

async function fetchSitemapSlugs() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("gears")
    .select("slug, created_at")
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  return data ?? [];
}

const getCachedSitemapSlugs = unstable_cache(
  async () => fetchSitemapSlugs(),
  ["pickleball-sitemap-slugs"],
  { revalidate: 3600, tags: [CACHE_TAGS.sitemap, CACHE_TAGS.gears] },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getCachedSitemapSlugs();
  const origins = [getMarketPublicUrl("intl"), getMarketPublicUrl("jp")];
  const staticPaths: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 0.7 },
    { path: "/pickleball", changeFrequency: "daily", priority: 1 },
    { path: "/pickleball/deals", changeFrequency: "daily", priority: 0.9 },
    { path: "/pickleball/compare", changeFrequency: "weekly", priority: 0.6 },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const origin of origins) {
    for (const page of staticPaths) {
      entries.push({
        url: `${origin}${page.path}`,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
      });
    }

    for (const gear of slugs) {
      entries.push({
        url: `${origin}/pickleball/${gear.slug}`,
        lastModified: gear.created_at ? new Date(gear.created_at) : undefined,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }

  return entries;
}
