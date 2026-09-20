/** Amazon.co.jp product search URL (tag added at redirect time). */
export function buildAmazonJpSearchUrl(keyword: string): string {
  const params = new URLSearchParams({
    k: keyword.replace(/\s+/g, " ").trim(),
  });
  return `https://www.amazon.co.jp/s?${params.toString()}`;
}

/** Placeholder yen stored for search links until PA-API provides real prices. */
export const AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN = 1;

/** Search-result links have no reliable price until PA-API is available. */
export function isAmazonJpSearchUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname.includes("amazon.co.jp") && parsed.pathname === "/s";
  } catch {
    return false;
  }
}
