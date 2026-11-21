/** Rakuten Ichiba mall search results (wrapped via buildAffiliateProductUrl at redirect). */
export function buildRakutenIchibaSearchUrl(keyword: string): string {
  const normalized = keyword.replace(/\s+/g, " ").trim();
  const encoded = encodeURIComponent(normalized).replace(/%20/g, "+");
  return `https://search.rakuten.co.jp/search/mall/${encoded}/`;
}