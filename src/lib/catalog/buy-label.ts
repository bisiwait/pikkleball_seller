export function buyCtaLabel(retailerName: string, isJapan: boolean): string {
  if (!isJapan) return "Shop now";
  return `${retailerName}で購入`;
}

/** Soft CTA for guides — confirm price on retailer site, not “buy now”. */
export function retailerPriceCheckLabel(retailerName: string): string {
  const compact =
    retailerName.includes("Amazon")
      ? "Amazon"
      : retailerName.includes("楽天")
        ? "楽天市場"
        : retailerName.includes("Yahoo")
          ? "Yahoo!ショッピング"
          : retailerName;
  return `${compact}で価格を見る`;
}
