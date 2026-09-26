/**
 * gear_prices.product_url must be absolute for NextResponse.redirect.
 * Scraped mall links are sometimes path-only (e.g. Pickleball Central carturl).
 */

/** Legacy marketing domains → live Shopify storefront. */
const PRODUCT_URL_HOST_ALIASES: Record<string, string> = {
  "honolulupickleballcompany.com": "808pickle.com",
  "www.honolulupickleballcompany.com": "808pickle.com",
};

export function normalizeProductUrlHost(productUrl: string): string {
  try {
    const parsed = new URL(productUrl);
    const replacement =
      PRODUCT_URL_HOST_ALIASES[parsed.hostname.toLowerCase()];
    if (replacement) {
      parsed.hostname = replacement;
      return parsed.href;
    }
  } catch {
    // ignore
  }
  return productUrl;
}

export function resolveAbsoluteProductUrl(
  productUrl: string,
  retailerBaseUrl: string | null | undefined,
): string {
  const trimmed = productUrl.trim();
  if (!trimmed) return trimmed;

  let absolute: string;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      absolute = new URL(trimmed).href;
    } catch {
      absolute = trimmed;
    }
  } else if (trimmed.startsWith("//")) {
    try {
      absolute = new URL(`https:${trimmed}`).href;
    } catch {
      absolute = trimmed;
    }
  } else {
    const base = retailerBaseUrl?.trim();
    if (!base) {
      absolute = trimmed;
    } else {
      try {
        const origin = base.replace(/\/$/, "");
        const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
        absolute = new URL(path, `${origin}/`).href;
      } catch {
        absolute = trimmed;
      }
    }
  }

  return normalizeProductUrlHost(absolute);
}

export function isValidOutboundHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
