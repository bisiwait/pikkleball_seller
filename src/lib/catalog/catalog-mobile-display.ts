import { formatPrice } from "@/lib/format";
import type { LowestOffer } from "@/types/gear";

/** One-line play-style chip on narrow cards (full labels stay on sm+). */
export function mobileProfileTagShort(label: string): string {
  const trimmed = label.trim();
  if (trimmed.startsWith("コントロール")) return "コントロール";
  if (trimmed.startsWith("パワー")) return "パワー";
  if (trimmed.startsWith("オールラウンド")) return "オールラウンド";
  if (trimmed.startsWith("スピン")) return "スピン";
  const paren = trimmed.indexOf("（");
  if (paren > 0) return trimmed.slice(0, paren);
  return trimmed;
}

export function catalogMobileLowestPriceLine(
  offer: LowestOffer,
  siteMarket: "jp" | "intl" = "jp",
): { priceText: string; retailerName: string; prefix: string } {
  const prefix = siteMarket === "jp" ? "最安値" : "Best";
  return {
    prefix,
    priceText: formatPrice(offer.effectivePrice, offer.currency),
    retailerName: offer.retailerName,
  };
}