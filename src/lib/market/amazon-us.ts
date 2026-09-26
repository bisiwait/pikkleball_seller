import { sanitizeAmazonSearchKeyword } from "@/lib/market/amazon-us-search-keyword";

/** Amazon.com product search URL (tag added at redirect time). */
export function buildAmazonUsSearchUrl(keyword: string): string {
  const params = new URLSearchParams();
  params.set("k", sanitizeAmazonSearchKeyword(keyword));
  return `https://www.amazon.com/s?${params.toString()}`;
}

/** Placeholder USD stored for search links until PA-API provides real prices. */
export const AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD = 0.01;

/** Search-result links have no reliable price until PA-API is available. */
export function isAmazonUsSearchUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return (
      (host === "amazon.com" || host.endsWith(".amazon.com")) &&
      parsed.pathname === "/s"
    );
  } catch {
    return false;
  }
}
