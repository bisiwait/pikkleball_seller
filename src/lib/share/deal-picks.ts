import { getDiscountPercent, hasActiveDeal } from "@/lib/catalog/deals";
import { getLowestOffer } from "@/lib/catalog/filters";
import { getMarketPublicUrl } from "@/lib/market/config";
import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearWithPrices, LowestOffer } from "@/types/gear";

export interface DealPick {
  gear: GearWithPrices;
  offer: LowestOffer;
  discountPercent: number | null;
  pageUrl: string;
}

function destinationForMarket(market: SiteMarket): DestinationCountry {
  return market === "jp" ? "JP" : "US";
}

export function buildDealPageUrl(slug: string, market: SiteMarket): string {
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  return `${origin}/pickleball/${slug}?utm_source=gearcompare&utm_medium=auto&utm_campaign=social`;
}

export function pickDealsForMarket(
  gears: GearWithPrices[],
  market: SiteMarket,
  limit = 12,
): DealPick[] {
  const destination = destinationForMarket(market);
  const picks: DealPick[] = [];

  for (const gear of gears) {
    const offer = getLowestOffer(gear, destination);
    if (!offer || !hasActiveDeal(offer)) continue;

    picks.push({
      gear,
      offer,
      discountPercent: getDiscountPercent(offer),
      pageUrl: buildDealPageUrl(gear.slug, market),
    });
  }

  picks.sort((a, b) => {
    const aDiscount = a.discountPercent ?? 0;
    const bDiscount = b.discountPercent ?? 0;
    if (aDiscount !== bDiscount) return bDiscount - aDiscount;
    return a.offer.effectivePrice - b.offer.effectivePrice;
  });

  return picks.slice(0, limit);
}

export function pickNextAutoPostCandidate(
  gears: GearWithPrices[],
  market: SiteMarket,
  postedSlugs: Set<string>,
): DealPick | null {
  const destination = destinationForMarket(market);
  const candidates: DealPick[] = [];

  for (const gear of gears) {
    if (postedSlugs.has(gear.slug)) continue;

    const offer = getLowestOffer(gear, destination);
    if (!offer) continue;

    const discountPercent = getDiscountPercent(offer);
    const deal = hasActiveDeal(offer);

    candidates.push({
      gear,
      offer,
      discountPercent,
      pageUrl: buildDealPageUrl(gear.slug, market),
    });

    if (!deal && candidates.length > 50) break;
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const aDeal = hasActiveDeal(a.offer) ? 1 : 0;
    const bDeal = hasActiveDeal(b.offer) ? 1 : 0;
    if (aDeal !== bDeal) return bDeal - aDeal;
    const aDiscount = a.discountPercent ?? 0;
    const bDiscount = b.discountPercent ?? 0;
    if (aDiscount !== bDiscount) return bDiscount - aDiscount;
    return a.offer.effectivePrice - b.offer.effectivePrice;
  });

  return candidates[0] ?? null;
}
