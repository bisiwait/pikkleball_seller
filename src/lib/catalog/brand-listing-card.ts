import "server-only";

import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { formatPrice, formatPriceRange } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { priceFreshnessLabel } from "@/lib/catalog/price-freshness";

export interface BrandListingCardDTO {
  slug: string;
  brand: string;
  title: string;
  imageUrl: string | null;
  tagLabels: string[];
  price:
    | {
        priceId: string;
        buyLabel: string;
        primaryLine: string;
        secondaryLine: string;
        freshnessLine: string | null;
      }
    | null;
  showSearchFallback: boolean;
}

export function toBrandListingCardDTO(
  entry: CatalogGearIndexEntry,
): BrandListingCardDTO {
  const { gear, offer, profileTags } = entry;
  const thickness = gear.specs?.thickness_mm;
  const tagLabels: string[] = [...profileTags];
  if (typeof thickness === "number") {
    tagLabels.push(`${thickness}mm`);
  }

  const shareable =
    offer != null && hasShareableJpPrice(offer) ? offer : null;

  let price: BrandListingCardDTO["price"] = null;
  if (shareable) {
    const primaryLine =
      shareable.usesLandedPrice &&
      shareable.landedMin != null &&
      shareable.landedMax != null
        ? `概算総額 ${formatPriceRange(shareable.landedMin, shareable.landedMax, shareable.currency)}`
        : `商品価格 ${formatPrice(shareable.effectivePrice, shareable.currency)}`;
    const secondaryLine =
      shareable.usesLandedPrice &&
      shareable.landedMin != null &&
      shareable.landedMax != null
        ? `商品 ${formatPrice(shareable.effectivePrice, shareable.currency)} · ${shareable.retailerName}`
        : shareable.retailerName;

    price = {
      priceId: shareable.priceId,
      buyLabel: buyCtaLabel(shareable.retailerName, true),
      primaryLine,
      secondaryLine,
      freshnessLine: priceFreshnessLabel(shareable.priceCheckedAt, "jp"),
    };
  }

  return {
    slug: gear.slug,
    brand: gear.brand,
    title: japanFacingName(gear.brand, gear.model),
    imageUrl: gear.image_url,
    tagLabels: tagLabels.slice(0, 3),
    price,
    showSearchFallback: shareable == null,
  };
}