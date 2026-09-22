import type { LowestOffer } from "@/types/gear";

export function hasActiveDeal(offer: LowestOffer | null | undefined): boolean {
  if (!offer) return false;
  return offer.couponCode != null || offer.rawPrice > offer.effectivePrice;
}

export function getDiscountPercent(offer: LowestOffer): number | null {
  if (offer.rawPrice <= offer.effectivePrice) return null;
  return Math.round((1 - offer.effectivePrice / offer.rawPrice) * 100);
}
