import "server-only";

import { getMarketPublicUrl } from "@/lib/market/config";
import { JP_BUDGET_GUIDES } from "@/lib/seo/jp-budget-guides";
import { JP_BRAND_PAGES } from "@/lib/seo/jp-brand-pages";
import { JP_GUIDES } from "@/lib/seo/jp-guides";
import { getJpVsPairs } from "@/lib/seo/jp-vs-pairs";
import { fetchPickleballSitemapGears } from "@/lib/seo/sitemap-gears";

/** Absolute URLs included in jp `sitemap.ts` (single source for IndexNow / snapshots). */
export async function buildJpSitemapAbsoluteUrls(): Promise<string[]> {
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const paths = [
    "/pickleball",
    "/pickleball/brand",
    ...JP_BRAND_PAGES.map((p) => `/pickleball/brand/${p.slug}`),
    "/pickleball/guide",
    "/pickleball/guide/unyou",
    "/pickleball/list",
    ...JP_GUIDES.map((g) => `/pickleball/guide/${g.slug}`),
    ...JP_BUDGET_GUIDES.map((g) => `/pickleball/guide/budget/${g.slug}`),
    "/pickleball/deals",
    "/pickleball/compare",
  ];

  const vsPairs = await getJpVsPairs();
  for (const pair of vsPairs) {
    paths.push(`/pickleball/vs/${pair.pairSlug}`);
  }

  const gears = await fetchPickleballSitemapGears();
  for (const gear of gears) {
    paths.push(`/pickleball/${gear.slug}`);
  }

  return [...new Set(paths.map((p) => `${origin}${p}`))].sort();
}

export function diffUrlSets(
  previous: string[],
  current: string[],
): { added: string[]; removed: string[] } {
  const prev = new Set(previous);
  const curr = new Set(current);
  const added = current.filter((url) => !prev.has(url));
  const removed = previous.filter((url) => !curr.has(url));
  return { added, removed };
}