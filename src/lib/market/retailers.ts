/** Japan domestic retailer names — used when DB market column is unavailable. */
export const JP_DOMESTIC_RETAILER_NAMES = new Set([
  "Amazon.co.jp",
  "楽天市場",
  "Yahoo!ショッピング",
  "PayPayモール",
  "デカトロン",
  "Pickleball ONE",
  "PICKLEMALL",
  "ヨドバシ.com",
  "スポーツデポ",
  "ゼビオ",
  "ミズノ",
  "ヨネックス",
]);

export function inferRetailerMarket(
  name: string,
  market: string | null | undefined,
): "intl" | "jp" {
  if (market === "jp" || market === "intl") return market;
  return JP_DOMESTIC_RETAILER_NAMES.has(name) ? "jp" : "intl";
}
