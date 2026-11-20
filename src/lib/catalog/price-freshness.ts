import type { SiteMarket } from "@/lib/market/types";

/** User-facing price sync timestamp (JST for JP). */
export function formatPriceCheckedAt(
  iso: string | null | undefined,
  market: SiteMarket = "jp",
): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;

  if (market === "jp") {
    return new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function priceFreshnessLabel(
  iso: string | null | undefined,
  market: SiteMarket = "jp",
): string | null {
  const formatted = formatPriceCheckedAt(iso, market);
  if (!formatted) return null;
  return market === "jp"
    ? `価格情報: ${formatted} 時点`
    : `Prices as of ${formatted}`;
}