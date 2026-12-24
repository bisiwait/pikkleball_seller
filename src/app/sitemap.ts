import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { getMarketPublicUrl } from "@/lib/market/config";
import { JP_BRAND_PAGES } from "@/lib/seo/jp-brand-pages";
import { JP_BUDGET_GUIDES } from "@/lib/seo/jp-budget-guides";
import { JP_GUIDES } from "@/lib/seo/jp-guides";
import { getJpVsPairs } from "@/lib/seo/jp-vs-pairs";
import { fetchPickleballSitemapGears } from "@/lib/seo/sitemap-gears";

const getCachedSitemapSlugs = unstable_cache(
  async () => fetchPickleballSitemapGears(),
  ["pickleball-sitemap-slugs-v3-shareable-jp"],
  { revalidate: 3600, tags: [CACHE_TAGS.sitemap, CACHE_TAGS.gears] },
);

/** Visible Japanese headings changed on this date. */
const JAPAN_COPY_UPDATED_AT = new Date("2026-10-09T09:00:00+09:00");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getCachedSitemapSlugs();
  const vsPairs = await getJpVsPairs();
  const origins = [getMarketPublicUrl("jp")];
  const staticPaths: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/pickleball", changeFrequency: "daily", priority: 1 },
    { path: "/pickleball/brand", changeFrequency: "daily", priority: 0.9 },
    ...JP_BRAND_PAGES.map((page) => ({
      path: `/pickleball/brand/${page.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    { path: "/pickleball/guide", changeFrequency: "daily", priority: 0.9 },
    { path: "/pickleball/guide/unyou", changeFrequency: "weekly", priority: 0.7 },
    { path: "/pickleball/list", changeFrequency: "daily", priority: 0.8 },
    ...JP_GUIDES.map((guide) => ({
      path: `/pickleball/guide/${guide.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.9,
    })),
    ...JP_BUDGET_GUIDES.map((guide) => ({
      path: `/pickleball/guide/budget/${guide.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
    { path: "/pickleball/deals", changeFrequency: "daily", priority: 0.9 },
    { path: "/pickleball/compare", changeFrequency: "weekly", priority: 0.6 },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const origin of origins) {
    for (const page of staticPaths) {
      entries.push({
        url: `${origin}${page.path}`,
        lastModified: JAPAN_COPY_UPDATED_AT,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
      });
    }

    for (const vs of vsPairs) {
      entries.push({
        url: `${origin}/pickleball/vs/${vs.pairSlug}`,
        lastModified: JAPAN_COPY_UPDATED_AT,
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const gear of slugs) {
      entries.push({
        url: `${origin}/pickleball/${gear.slug}`,
        lastModified:
          gear.created_at && new Date(gear.created_at) > JAPAN_COPY_UPDATED_AT
            ? new Date(gear.created_at)
            : JAPAN_COPY_UPDATED_AT,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }

  return entries;
}
