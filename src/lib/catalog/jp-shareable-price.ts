import { AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN } from "@/lib/market/amazon-jp";
import { filterMonetizedPrices } from "@/lib/catalog/market-offer";
import type { SiteMarket } from "@/lib/market/types";
import type { GearWithPrices } from "@/types/gear";

/** True when at least one JP monetized row is a real (non-placeholder) yen price. */
export function gearHasShareableJpPrice(
  gear: GearWithPrices,
  market: SiteMarket,
): boolean {
  if (market !== "jp") return false;

  const monetized = filterMonetizedPrices(gear.gear_prices, market);
  return monetized.some(
    (price) =>
      price.currency === "JPY" &&
      price.effective_price > AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN,
  );
}