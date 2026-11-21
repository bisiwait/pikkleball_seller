/** Marketplace search query for JP fallback links (brand + product name). */
export function buildJpGearMarketplaceSearchKeyword(
  brand: string,
  model: string,
): string {
  return `${brand} ${model}`.replace(/\s+/g, " ").trim();
}