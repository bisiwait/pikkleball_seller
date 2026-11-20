import "server-only";

import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { formatPrice } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearWithPrices } from "@/types/gear";

export interface RelatedPaddleLink {
  slug: string;
  brand: string;
  model: string;
  displayName: string;
  priceLabel: string | null;
  price: number | null;
}

function isListableOffer(
  offer: ReturnType<typeof getMarketLowestOffer>,
  market: SiteMarket,
): boolean {
  if (!offer) return false;
  if (market === "jp") return hasShareableJpPrice(offer);
  return offer.effectivePrice > 1;
}

function toLink(
  gear: GearWithPrices,
  destination: DestinationCountry,
  market: SiteMarket,
): RelatedPaddleLink | null {
  const offer = getMarketLowestOffer(gear, destination, market);
  if (!isListableOffer(offer, market) || !offer) return null;
  return {
    slug: gear.slug,
    brand: gear.brand,
    model: gear.model,
    displayName:
      market === "jp"
        ? japanFacingName(gear.brand, gear.model)
        : `${gear.brand} ${gear.model}`,
    priceLabel: formatPrice(offer.effectivePrice, offer.currency),
    price: offer.effectivePrice,
  };
}

export function selectSameBrandPaddles(
  current: GearWithPrices,
  catalog: GearWithPrices[],
  destination: DestinationCountry,
  market: SiteMarket,
  limit = 4,
): RelatedPaddleLink[] {
  const brandKey = current.brand.toLowerCase();
  const links = catalog
    .filter(
      (gear) =>
        gear.slug !== current.slug &&
        gear.brand.toLowerCase() === brandKey,
    )
    .map((gear) => toLink(gear, destination, market))
    .filter((link): link is RelatedPaddleLink => link != null)
    .sort((a, b) => (a.price ?? 0) - (b.price ?? 0));

  return links.slice(0, limit);
}

export function selectSimilarPricePaddles(
  current: GearWithPrices,
  catalog: GearWithPrices[],
  referencePrice: number | null | undefined,
  destination: DestinationCountry,
  market: SiteMarket,
  excludeSlugs: Set<string>,
  limit = 4,
): RelatedPaddleLink[] {
  if (referencePrice == null || !Number.isFinite(referencePrice)) return [];

  const band = Math.max(3000, referencePrice * 0.2);
  const min = referencePrice - band;
  const max = referencePrice + band;

  const links = catalog
    .filter((gear) => gear.slug !== current.slug && !excludeSlugs.has(gear.slug))
    .map((gear) => toLink(gear, destination, market))
    .filter((link): link is RelatedPaddleLink => link != null && link.price != null)
    .filter((link) => link.price! >= min && link.price! <= max)
    .sort(
      (a, b) =>
        Math.abs((a.price ?? 0) - referencePrice) -
        Math.abs((b.price ?? 0) - referencePrice),
    );

  return links.slice(0, limit);
}