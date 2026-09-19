/** Affiliate-enabled retailers on jp.pbprice.com (display / sync order). */
export const JP_AFFILIATE_RETAILER_NAMES = [
  "Amazon.co.jp",
  "楽天市場",
  "Yahoo!ショッピング",
  "Pickleball ONE",
] as const;

export type JpAffiliateRetailerName = (typeof JP_AFFILIATE_RETAILER_NAMES)[number];

export const JP_AFFILIATE_RETAILER_SET = new Set<string>(
  JP_AFFILIATE_RETAILER_NAMES,
);

/** Legacy JP retailers removed from the Japan site (pruned by seed:retailers). */
export const DEPRECATED_JP_RETAILER_NAMES = [
  "PayPayモール",
  "デカトロン",
  "PICKLEMALL",
  "ヨドバシ.com",
  "スポーツデポ",
  "ゼビオ",
  "ミズノ",
  "ヨネックス",
] as const;

/** @deprecated Prefer JP_AFFILIATE_RETAILER_SET */
export const JP_DOMESTIC_RETAILER_NAMES = JP_AFFILIATE_RETAILER_SET;

export function isJpAffiliateRetailer(name: string): boolean {
  return JP_AFFILIATE_RETAILER_SET.has(name);
}

export function inferRetailerMarket(
  name: string,
  market: string | null | undefined,
): "intl" | "jp" {
  if (market === "jp" || market === "intl") return market;
  return isJpAffiliateRetailer(name) ? "jp" : "intl";
}
