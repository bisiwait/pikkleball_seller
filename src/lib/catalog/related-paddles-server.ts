import "server-only";

import { withTimeout } from "@/lib/async/with-timeout";
import { getPickleballJpPriceIndex } from "@/lib/catalog/jp-price-index";
import {
  selectSameBrandPaddles,
  selectSimilarPricePaddles,
  type RelatedPaddleLink,
} from "@/lib/catalog/related-paddles";
import {
  fetchGearsByBrandForMarket,
  getCachedPickleballGears,
} from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearWithPrices } from "@/types/gear";

function pickSimilarFromIndex(
  gear: GearWithPrices,
  referencePrice: number | null,
  market: SiteMarket,
  index: Awaited<ReturnType<typeof getPickleballJpPriceIndex>>,
  excludeSlugs: Set<string>,
  limit: number,
): RelatedPaddleLink[] {
  if (referencePrice == null || !Number.isFinite(referencePrice)) return [];

  const band = Math.max(3000, referencePrice * 0.2);
  const min = referencePrice - band;
  const max = referencePrice + band;

  return index
    .filter(
      (row) =>
        row.slug !== gear.slug &&
        !excludeSlugs.has(row.slug) &&
        row.effectivePrice >= min &&
        row.effectivePrice <= max,
    )
    .sort(
      (a, b) =>
        Math.abs(a.effectivePrice - referencePrice) -
        Math.abs(b.effectivePrice - referencePrice),
    )
    .slice(0, limit)
    .map((row) => ({
      slug: row.slug,
      brand: row.brand,
      model: row.model,
      displayName:
        market === "jp"
          ? japanFacingName(row.brand, row.model)
          : `${row.brand} ${row.model}`,
      priceLabel: formatPrice(row.effectivePrice, "JPY"),
      price: row.effectivePrice,
    }));
}

export interface ProductRelatedLinksResult {
  sameBrand: RelatedPaddleLink[];
  similarPrice: RelatedPaddleLink[];
}

export async function fetchProductRelatedLinks(
  gear: GearWithPrices,
  destination: DestinationCountry,
  market: SiteMarket,
  referencePrice: number | null | undefined,
): Promise<ProductRelatedLinksResult> {
  const sameBrandGears = await withTimeout(
    "sameBrandGears",
    fetchGearsByBrandForMarket(gear.brand, gear.slug, market, 32),
    5000,
    [],
  );

  const sameBrand = selectSameBrandPaddles(
    gear,
    sameBrandGears,
    destination,
    market,
    4,
  );

  const excludeSlugs = new Set([gear.slug, ...sameBrand.map((l) => l.slug)]);

  if (market === "jp") {
    const index = await withTimeout(
      "jpPriceIndex",
      getPickleballJpPriceIndex(),
      5000,
      [],
    );
    let similarPrice = pickSimilarFromIndex(
      gear,
      referencePrice ?? null,
      market,
      index,
      excludeSlugs,
      4,
    );
    if (sameBrand.length + similarPrice.length < 4) {
      similarPrice = pickSimilarFromIndex(
        gear,
        referencePrice ?? null,
        market,
        index,
        excludeSlugs,
        8,
      );
    }
    return { sameBrand, similarPrice };
  }

  const catalog = await withTimeout(
    "intlCatalogSnapshot",
    getCachedPickleballGears(),
    5000,
    [],
  );
  let similarPrice = selectSimilarPricePaddles(
    gear,
    catalog,
    referencePrice,
    destination,
    market,
    excludeSlugs,
    4,
  );
  while (
    sameBrand.length + similarPrice.length < 4 &&
    similarPrice.length < 12
  ) {
    similarPrice = selectSimilarPricePaddles(
      gear,
      catalog,
      referencePrice,
      destination,
      market,
      excludeSlugs,
      similarPrice.length + 2,
    );
    if (similarPrice.length >= 12) break;
  }

  return { sameBrand, similarPrice };
}