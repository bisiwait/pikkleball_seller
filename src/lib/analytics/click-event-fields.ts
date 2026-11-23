export type ClickEventKind = "purchase" | "jp_search";

export type ClickPageType =
  | "brand"
  | "product"
  | "guide"
  | "compare"
  | "catalog"
  | "pickleball_other"
  | "other"
  | "unknown";

const SITE_HOST_ALLOWLIST = new Set([
  "jp.pbprice.com",
  "www.pbprice.com",
  "pbprice.com",
  "localhost",
  "127.0.0.1",
]);

function isAllowedRefererHost(hostname: string): boolean {
  if (SITE_HOST_ALLOWLIST.has(hostname)) return true;
  return hostname.endsWith(".vercel.app");
}

/** Pathname only from same-site Referer; empty when missing or off-site. */
export function sourcePathFromReferer(referer: string | null): string {
  if (!referer?.trim()) return "";
  try {
    const url = new URL(referer);
    if (!isAllowedRefererHost(url.hostname)) return "";
    const path = url.pathname;
    return path.startsWith("/") ? path : `/${path}`;
  } catch {
    return "";
  }
}

export function pageTypeFromSourcePath(sourcePath: string): ClickPageType {
  if (!sourcePath) return "unknown";
  if (sourcePath.startsWith("/pickleball/brand/")) return "brand";
  if (/^\/pickleball\/[^/]+$/.test(sourcePath)) return "product";
  if (sourcePath.startsWith("/guide")) return "guide";
  if (sourcePath.includes("compare")) return "compare";
  if (sourcePath === "/" || sourcePath.startsWith("/catalog")) return "catalog";
  if (sourcePath.startsWith("/pickleball")) return "pickleball_other";
  return "other";
}

/** Normalize retailer display name to reporting marketplace key. */
export function marketplaceFromRetailerName(retailerName: string): string {
  const lower = retailerName.toLowerCase();
  if (lower.includes("rakuten") || retailerName.includes("楽天")) return "rakuten";
  if (lower.includes("amazon")) return "amazon";
  if (lower.includes("yahoo")) return "yahoo";
  const trimmed = retailerName.trim();
  return trimmed ? trimmed.slice(0, 64) : "unknown";
}