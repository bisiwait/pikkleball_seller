import "server-only";

import { getLowestOffer } from "@/lib/catalog/filters";
import { isRetailerAffiliateConfigured } from "@/lib/affiliate";
import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearPriceWithRetailer, GearWithPrices, LowestOffer } from "@/types/gear";

export function filterMonetizedPrices(
  prices: GearPriceWithRetailer[],
  market: SiteMarket,
): GearPriceWithRetailer[] {
  if (market !== "jp") return prices;

  return prices.filter((price) =>
    isRetailerAffiliateConfigured(
      price.retailers.name,
      price.retailers.affiliate_param_template,
    ),
  );
}

export function getMarketLowestOffer(
  gear: GearWithPrices,
  destination: DestinationCountry,
  market: SiteMarket,
): LowestOffer | null {
  const monetized = filterMonetizedPrices(gear.gear_prices, market);
  if (monetized.length === 0) return null;

  return getLowestOffer({ ...gear, gear_prices: monetized }, destination);
}
