/**
 * gear_prices.product_url must be absolute for NextResponse.redirect.
 * Scraped mall links are sometimes path-only (e.g. Pickleball Central carturl).
 */
export function resolveAbsoluteProductUrl(
  productUrl: string,
  retailerBaseUrl: string | null | undefined,
): string {
  const trimmed = productUrl.trim();
  if (!trimmed) return trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).href;
    } catch {
      return trimmed;
    }
  }

  if (trimmed.startsWith("//")) {
    try {
      return new URL(`https:${trimmed}`).href;
    } catch {
      return trimmed;
    }
  }

  const base = retailerBaseUrl?.trim();
  if (!base) return trimmed;

  try {
    const origin = base.replace(/\/$/, "");
    const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return new URL(path, `${origin}/`).href;
  } catch {
    return trimmed;
  }
}

export function isValidOutboundHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
