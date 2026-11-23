import "server-only";

import { unstable_cache } from "next/cache";
import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getJpCatalogListingIndex } from "@/lib/catalog/jp-catalog-listing-index";
import { CACHE_TAGS } from "@/lib/cache/tags";

export const JP_BUDGET_GUIDE_SLUGS = [
  "under-15000",
  "15000-25000",
  "over-25000",
] as const;

export type JpBudgetGuideSlug = (typeof JP_BUDGET_GUIDE_SLUGS)[number];

export interface JpBudgetGuideMeta {
  slug: JpBudgetGuideSlug;
  h1: string;
  title: string;
  description: string;
  lead: string;
}

export const JP_BUDGET_GUIDES: JpBudgetGuideMeta[] = [
  {
    slug: "under-15000",
    h1: "1.5万円以下のピックルボールパドル",
    title: "1.5万円以下のピックルボールパドル — 国内最安値順",
    description:
      "楽天市場・Amazon.co.jpで1.5万円以下に価格があるピックルボールパドルを、安い順に並べた一覧です。",
    lead: "表示は各モデルの国内最安です。在庫と送料は店舗ページでご確認ください。",
  },
  {
    slug: "15000-25000",
    h1: "1.5万〜2.5万円のピックルボールパドル",
    title: "1.5万〜2.5万円のピックルボールパドル — 国内最安値順",
    description:
      "最安価格が1.5万円以上2.5万円未満のピックルボールパドルを、安い順に並べた一覧です。",
    lead: "中価格帯で国内ショップに掲載があるモデルだけを出しています。",
  },
  {
    slug: "over-25000",
    h1: "2.5万円以上のピックルボールパドル",
    title: "2.5万円以上のピックルボールパドル — 国内最安値順",
    description:
      "最安価格が2.5万円以上のピックルボールパドルを、安い順に並べた一覧です。",
    lead: "上位モデル・人気ブランドで、国内に価格データがあるものを価格の安い順に並べています。",
  },
];

export function findJpBudgetGuide(slug: string): JpBudgetGuideMeta | undefined {
  return JP_BUDGET_GUIDES.find((g) => g.slug === slug);
}

function inBudgetTier(
  price: number,
  tier: JpBudgetGuideSlug,
): boolean {
  if (tier === "under-15000") return price < 15_000;
  if (tier === "15000-25000") return price >= 15_000 && price < 25_000;
  return price >= 25_000;
}

export function selectBudgetIndexEntries(
  index: CatalogGearIndexEntry[],
  tier: JpBudgetGuideSlug,
): CatalogGearIndexEntry[] {
  return index
    .filter((entry) => {
      if (!hasShareableJpPrice(entry.offer) || entry.effectivePrice == null) {
        return false;
      }
      return inBudgetTier(entry.effectivePrice, tier);
    })
    .sort((a, b) => (a.effectivePrice ?? 0) - (b.effectivePrice ?? 0));
}

const getCachedBudgetCounts = unstable_cache(
  async (): Promise<Record<JpBudgetGuideSlug, number>> => {
    const index = await getJpCatalogListingIndex();
    const out = {} as Record<JpBudgetGuideSlug, number>;
    for (const slug of JP_BUDGET_GUIDE_SLUGS) {
      out[slug] = selectBudgetIndexEntries(index, slug).length;
    }
    return out;
  },
  ["pickleball-jp-budget-counts-v1"],
  { revalidate: 300, tags: [CACHE_TAGS.gears] },
);

export async function getJpBudgetGuideCounts(): Promise<
  Record<JpBudgetGuideSlug, number>
> {
  return getCachedBudgetCounts();
}

export async function getBudgetIndexEntries(
  tier: JpBudgetGuideSlug,
): Promise<CatalogGearIndexEntry[]> {
  const index = await getJpCatalogListingIndex();
  return selectBudgetIndexEntries(index, tier);
}