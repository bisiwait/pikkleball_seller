import { demandBrandRank, isSecondaryListing } from "@/lib/catalog/demand-brands";
import {
  getDiscountPercent,
  hasActiveDeal,
  hasShareableJpPrice,
} from "@/lib/catalog/deals";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import "server-only";
import {
  AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN,
  isAmazonJpSearchUrl,
} from "@/lib/market/amazon-jp";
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

/** coupon_deals = explicit coupon/discount; best_price = JP fallback for SNS sharing */
export type DealPickMode = "coupon_deals" | "best_price";

export interface DealPickResult {
  picks: DealPick[];
  mode: DealPickMode;
}

function destinationForMarket(market: SiteMarket): DestinationCountry {
  return market === "jp" ? "JP" : "US";
}

export function buildDealPageUrl(slug: string, market: SiteMarket): string {
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  return `${origin}/pickleball/${slug}?utm_source=gearcompare&utm_medium=auto&utm_campaign=social`;
}

function countComparableJpPrices(gear: GearWithPrices): number {
  return gear.gear_prices.filter(
    (price) =>
      price.in_stock &&
      !isAmazonJpSearchUrl(price.product_url) &&
      price.effective_price > AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN,
  ).length;
}

function pickCouponDeals(
  gears: GearWithPrices[],
  market: SiteMarket,
  limit: number,
): DealPick[] {
  const destination = destinationForMarket(market);
  const picks: DealPick[] = [];

  for (const gear of gears) {
    const offer = getMarketLowestOffer(gear, destination, market);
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

function pickJpBestPricePicks(
  gears: GearWithPrices[],
  limit: number,
): DealPick[] {
  const picks: DealPick[] = [];

  for (const gear of gears) {
    const offer = getMarketLowestOffer(gear, "JP", "jp");
    if (!offer || !hasShareableJpPrice(offer)) continue;

    picks.push({
      gear,
      offer,
      discountPercent: getDiscountPercent(offer),
      pageUrl: buildDealPageUrl(gear.slug, "jp"),
    });
  }

  picks.sort((a, b) => {
    const rank = demandBrandRank(a.gear.brand) - demandBrandRank(b.gear.brand);
    if (rank !== 0) return rank;
    const secondary =
      Number(isSecondaryListing(a.gear.model)) -
      Number(isSecondaryListing(b.gear.model));
    if (secondary !== 0) return secondary;
    return a.offer.effectivePrice - b.offer.effectivePrice;
  });

  return interleaveByBrand(picks, limit);
}

function interleaveByBrand(picks: DealPick[], limit: number): DealPick[] {
  const groups = new Map<string, DealPick[]>();
  const order: string[] = [];

  for (const pick of picks) {
    const key = pick.gear.brand.trim().toLowerCase();
    const group = groups.get(key);
    if (group) {
      group.push(pick);
      continue;
    }
    groups.set(key, [pick]);
    order.push(key);
  }

  const result: DealPick[] = [];
  let added = true;
  while (result.length < limit && added) {
    added = false;
    for (const key of order) {
      const next = groups.get(key)?.shift();
      if (!next) continue;
      result.push(next);
      added = true;
      if (result.length >= limit) break;
    }
  }

  return result;
}

export function pickDealsForMarket(
  gears: GearWithPrices[],
  market: SiteMarket,
  limit = 12,
): DealPickResult {
  const couponDeals = pickCouponDeals(gears, market, limit);

  if (couponDeals.length > 0 || market !== "jp") {
    return { picks: couponDeals, mode: "coupon_deals" };
  }

  return {
    picks: pickJpBestPricePicks(gears, limit),
    mode: "best_price",
  };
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

    const offer = getMarketLowestOffer(gear, destination, market);
    if (!offer) continue;
    if (market === "jp" && !hasShareableJpPrice(offer) && !hasActiveDeal(offer)) {
      continue;
    }

    const discountPercent = getDiscountPercent(offer);

    candidates.push({
      gear,
      offer,
      discountPercent,
      pageUrl: buildDealPageUrl(gear.slug, market),
    });

    if (!hasActiveDeal(offer) && candidates.length > 50) break;
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const aDeal = hasActiveDeal(a.offer) ? 1 : 0;
    const bDeal = hasActiveDeal(b.offer) ? 1 : 0;
    if (aDeal !== bDeal) return bDeal - aDeal;
    const aDiscount = a.discountPercent ?? 0;
    const bDiscount = b.discountPercent ?? 0;
    if (aDiscount !== bDiscount) return bDiscount - aDiscount;
    if (market === "jp") {
      const aRakuten = a.offer.retailerName.includes("楽天") ? 1 : 0;
      const bRakuten = b.offer.retailerName.includes("楽天") ? 1 : 0;
      if (aRakuten !== bRakuten) return bRakuten - aRakuten;
      const aRetailers = countComparableJpPrices(a.gear);
      const bRetailers = countComparableJpPrices(b.gear);
      if (aRetailers !== bRetailers) return bRetailers - aRetailers;
    }
    return a.offer.effectivePrice - b.offer.effectivePrice;
  });

  return candidates[0] ?? null;
}

/** Stable JST week bucket for rotating manual share picks. */
export function weekIndexJst(now = new Date()): number {
  const dayKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const noonJst = new Date(`${dayKey}T12:00:00+09:00`).getTime();
  return Math.floor(noonJst / (7 * 24 * 60 * 60 * 1000));
}

/** Three brand-diverse picks that rotate weekly — for free X/LINE sharing. */
export function pickWeeklySharePicks(
  gears: GearWithPrices[],
  market: SiteMarket,
  count = 3,
): DealPick[] {
  const { picks } = pickDealsForMarket(gears, market, 48);
  if (picks.length === 0) return [];

  const start = weekIndexJst() % picks.length;
  const selected: DealPick[] = [];
  const seenBrands = new Set<string>();

  for (let offset = 0; offset < picks.length && selected.length < count; offset += 1) {
    const pick = picks[(start + offset) % picks.length]!;
    const brand = pick.gear.brand.trim().toLowerCase();
    if (seenBrands.has(brand)) continue;
    seenBrands.add(brand);
    selected.push({
      ...pick,
      pageUrl: pick.pageUrl.replace(
        "utm_medium=auto",
        "utm_medium=share&utm_campaign=weekly",
      ),
    });
  }

  return selected;
}
