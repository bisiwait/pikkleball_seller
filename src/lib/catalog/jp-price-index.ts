import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { isIndexablePickleballProductPage } from "@/lib/seo/indexable-product";
import { getCachedPickleballGears } from "@/lib/data/gears";

export interface JpPriceIndexRow {
  slug: string;
  brand: string;
  model: string;
  effectivePrice: number;
}

const getIndex = unstable_cache(
  async (): Promise<JpPriceIndexRow[]> => {
    const gears = await getCachedPickleballGears();
    const rows: JpPriceIndexRow[] = [];

    for (const gear of gears) {
      if (!isIndexablePickleballProductPage(gear)) continue;
      const offer = getMarketLowestOffer(gear, "JP", "jp");
      if (!hasShareableJpPrice(offer) || !offer) continue;
      rows.push({
        slug: gear.slug,
        brand: gear.brand,
        model: gear.model,
        effectivePrice: offer.effectivePrice,
      });
    }

    return rows;
  },
  ["pickleball-jp-price-index-v1"],
  { revalidate: 300, tags: [CACHE_TAGS.gears] },
);

export async function getPickleballJpPriceIndex(): Promise<JpPriceIndexRow[]> {
  return getIndex();
}