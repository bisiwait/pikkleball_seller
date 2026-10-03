export function buyCtaLabel(retailerName: string, isJapan: boolean): string {
  if (!isJapan) return "Shop now";
  return `${retailerName}で購入`;
}
