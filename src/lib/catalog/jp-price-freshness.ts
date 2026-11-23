import { AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN } from "@/lib/market/amazon-jp";
import { gearHasShareableJpPrice } from "@/lib/catalog/jp-shareable-price";
import { filterMonetizedPrices } from "@/lib/catalog/market-offer";
import type { SiteMarket } from "@/lib/market/types";
import type { GearWithPrices } from "@/types/gear";

/** Max age of latest shareable JP price row before we show marketplace search hint. */
export const JP_STALE_PRICE_AGE_DAYS = 30;

const JP_STALE_PRICE_MAX_AGE_MS =
  JP_STALE_PRICE_AGE_DAYS * 24 * 60 * 60 * 1000;

/** Latest `last_checked_at` among monetized shareable JPY price rows. */
export function getLatestShareableJpPriceCheckedAt(
  gear: GearWithPrices,
  market: SiteMarket,
): Date | null {
  if (market !== "jp") return null;

  const monetized = filterMonetizedPrices(gear.gear_prices, market);
  let latestMs: number | null = null;

  for (const price of monetized) {
    if (
      price.currency !== "JPY" ||
      price.effective_price <= AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN
    ) {
      continue;
    }
    if (!price.last_checked_at) continue;
    const ms = Date.parse(price.last_checked_at);
    if (!Number.isFinite(ms)) continue;
    latestMs = latestMs == null ? ms : Math.max(latestMs, ms);
  }

  return latestMs != null ? new Date(latestMs) : null;
}

/**
 * Shareable JP price exists, but the newest matching row is older than
 * {@link JP_STALE_PRICE_AGE_DAYS} (auto-clears after batch sync updates rows).
 */
export function gearHasStaleShareableJpPrice(
  gear: GearWithPrices,
  market: SiteMarket,
  nowMs: number = Date.now(),
): boolean {
  if (!gearHasShareableJpPrice(gear, market)) return false;

  const latest = getLatestShareableJpPriceCheckedAt(gear, market);
  if (latest == null) return true;

  return nowMs - latest.getTime() > JP_STALE_PRICE_MAX_AGE_MS;
}