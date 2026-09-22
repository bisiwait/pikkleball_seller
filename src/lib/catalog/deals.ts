import { AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN } from "@/lib/market/amazon-jp";
import type { LowestOffer } from "@/types/gear";

export function hasActiveDeal(offer: LowestOffer | null | undefined): boolean {
  if (!offer) return false;
  return offer.couponCode != null || offer.rawPrice > offer.effectivePrice;
}

/** JP listings with real yen prices (excludes Amazon search-link placeholders). */
export function hasShareableJpPrice(offer: LowestOffer | null | undefined): boolean {
  if (!offer) return false;
  return (
    offer.currency === "JPY" &&
    offer.effectivePrice > AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN
  );
}

export function getDiscountPercent(offer: LowestOffer): number | null {
  if (offer.rawPrice <= offer.effectivePrice) return null;
  return Math.round((1 - offer.effectivePrice / offer.rawPrice) * 100);
}
