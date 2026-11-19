/** Canonical Amazon.com product URL from a 10-character ASIN (no affiliate tag). */
export function buildAmazonUsDpUrl(asin: string): string {
  return `https://www.amazon.com/dp/${asin}`;
}

/** Accept raw ASIN or extract from an amazon.com /dp/ or /gp/product/ URL. */
export function normalizeAmazonUsAsin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();
      if (host !== "amazon.com" && !host.endsWith(".amazon.com")) {
        return null;
      }
      const dpMatch = parsed.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (dpMatch?.[1]) return dpMatch[1].toUpperCase();
      return null;
    } catch {
      return null;
    }
  }

  const asin = trimmed.toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(asin)) return null;
  return asin;
}
