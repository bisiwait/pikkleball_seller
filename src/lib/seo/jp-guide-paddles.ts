import "server-only";

import { demandBrandRank, isSecondaryListing } from "@/lib/catalog/demand-brands";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { formatPrice } from "@/lib/format";
import { japaneseSearchName } from "@/lib/seo/jp-search-name";
import type { GearWithPrices } from "@/types/gear";

export interface GuidePaddle {
  slug: string;
  brand: string;
  model: string;
  imageUrl: string | null;
  jaName: string | null;
  price: number;
  priceLabel: string;
  priceId: string;
  retailerName: string;
  playStyle: string | null;
  thickness: number | null;
  secondary: boolean;
}

const GUIDE_LIMIT = 18;

function thicknessMm(gear: GearWithPrices): number | null {
  const raw = gear.specs?.thickness_mm;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  const match = `${gear.brand} ${gear.model}`.match(/(\d+(?:\.\d+)?)\s*mm/i);
  return match ? Number(match[1]) : null;
}

function toGuidePaddle(gear: GearWithPrices): GuidePaddle | null {
  const offer = getMarketLowestOffer(gear, "JP", "jp");
  if (!hasShareableJpPrice(offer) || !offer) return null;
  const profile = buildPaddleProfile(
    { brand: gear.brand, model: gear.model, specs: gear.specs },
    "jp",
  );
  return {
    slug: gear.slug,
    brand: gear.brand,
    model: gear.model,
    imageUrl: gear.image_url,
    jaName: japaneseSearchName(gear.brand, gear.model),
    price: offer.effectivePrice,
    priceLabel: formatPrice(offer.effectivePrice, offer.currency),
    priceId: offer.priceId,
    retailerName: offer.retailerName,
    playStyle: profile.playStyle,
    thickness: thicknessMm(gear),
    secondary: isSecondaryListing(gear.model),
  };
}

function byDemandThenPrice(a: GuidePaddle, b: GuidePaddle): number {
  const rank = demandBrandRank(a.brand) - demandBrandRank(b.brand);
  if (rank !== 0) return rank;
  return a.price - b.price;
}

function onePerBrand(paddles: GuidePaddle[], limit: number): GuidePaddle[] {
  const picked: GuidePaddle[] = [];
  const seen = new Set<string>();
  const ordered = [...paddles].sort(byDemandThenPrice);
  for (const paddle of ordered) {
    const brand = paddle.brand.toLowerCase();
    if (seen.has(brand)) continue;
    seen.add(brand);
    picked.push(paddle);
    if (picked.length >= limit) break;
  }
  if (picked.length >= limit) return picked;
  for (const paddle of ordered) {
    if (picked.some((item) => item.slug === paddle.slug)) continue;
    picked.push(paddle);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function selectGuidePaddles(
  slug: string,
  gears: GearWithPrices[],
): GuidePaddle[] {
  const paddles = gears
    .map(toGuidePaddle)
    .filter((paddle): paddle is GuidePaddle => paddle != null);

  if (slug === "osusume") {
    return onePerBrand(
      paddles.filter((paddle) => !paddle.secondary),
      GUIDE_LIMIT,
    );
  }

  if (slug === "beginner") {
    const affordable = paddles
      .filter((paddle) => !paddle.secondary && paddle.price <= 28000)
      .sort((a, b) => a.price - b.price);
    if (affordable.length >= 6) return affordable.slice(0, GUIDE_LIMIT);
    return paddles
      .filter((paddle) => !paddle.secondary && paddle.price <= 40000)
      .sort((a, b) => a.price - b.price)
      .slice(0, GUIDE_LIMIT);
  }

  if (slug === "yasui") {
    const main = paddles
      .filter((paddle) => !paddle.secondary)
      .sort((a, b) => a.price - b.price);
    const source = main.length >= 6 ? main : [...paddles].sort((a, b) => a.price - b.price);
    return source.slice(0, GUIDE_LIMIT);
  }

  if (slug === "power") {
    return paddles
      .filter((paddle) => paddle.playStyle === "power" && !paddle.secondary)
      .sort(byDemandThenPrice)
      .slice(0, GUIDE_LIMIT);
  }

  if (slug === "control") {
    return paddles
      .filter((paddle) => paddle.playStyle === "control" && !paddle.secondary)
      .sort(byDemandThenPrice)
      .slice(0, GUIDE_LIMIT);
  }

  if (slug === "16mm") {
    return paddles
      .filter(
        (paddle) =>
          !paddle.secondary &&
          paddle.thickness != null &&
          paddle.thickness >= 15.5 &&
          paddle.thickness < 16.5,
      )
      .sort(byDemandThenPrice)
      .slice(0, GUIDE_LIMIT);
  }

  return [];
}
