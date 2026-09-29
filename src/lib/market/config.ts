import type { SiteMarket } from "./types";

export const MARKET_COOKIE = "gearcompare_market";

export const DEFAULT_SITE_MARKET: SiteMarket = "jp";

/** Set `NEXT_PUBLIC_INTL_EDITION_ENABLED=true` to restore www / intl behavior. */
export function isIntlEditionEnabled(): boolean {
  return process.env.NEXT_PUBLIC_INTL_EDITION_ENABLED === "true";
}

/** Hostnames that serve the Japan domestic edition. */
export const JP_SITE_HOSTS = new Set([
  "jp.pbprice.com",
  "jp.localhost",
  "jp.localhost:3000",
]);

/** Legacy overseas hostnames — redirect to JP edition (same path). */
export const LEGACY_INTL_SITE_HOSTS = new Set([
  "www.pbprice.com",
  "pbprice.com",
]);

export function coerceSiteMarket(market: SiteMarket): SiteMarket {
  if (market === "intl" && !isIntlEditionEnabled()) return "jp";
  return market;
}

export function buildJpEditionRedirectUrl(
  host: string | null | undefined,
  pathname: string,
  search: string,
): string | null {
  if (!host || isIntlEditionEnabled()) return null;

  const hostname = host.toLowerCase().split(":")[0]!;
  if (hostname.startsWith("jp.") || hostname === "jp") return null;
  if (hostname.includes("localhost") || hostname.endsWith(".vercel.app")) {
    return null;
  }
  if (!LEGACY_INTL_SITE_HOSTS.has(hostname)) return null;

  const jpOrigin = getMarketPublicUrl("jp").replace(/\/$/, "");
  return `${jpOrigin}${pathname}${search}`;
}

export const MARKET_LABELS: Record<SiteMarket, string> = {
  intl: "海外版",
  jp: "日本版",
};

export const MARKET_SITE_NAMES: Record<SiteMarket, string> = {
  intl: "PBprice",
  jp: "PBprice JP",
};

/** Public URLs for cross-linking between editions. */
export function getMarketPublicUrl(market: SiteMarket): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "https://jp.pbprice.com";

  if (market === "jp") {
    try {
      const url = new URL(base);
      if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
        return `${url.protocol}//jp.localhost:${url.port || "3000"}`;
      }
      let host = url.hostname.replace(/^www\./, "");
      if (!host.startsWith("jp.")) {
        host = `jp.${host}`;
      }
      url.hostname = host;
      return url.origin;
    } catch {
      return "https://jp.pbprice.com";
    }
  }

  return base;
}

export function parseSiteMarket(value: string | undefined | null): SiteMarket {
  if (value === "jp" || value === "intl") {
    return coerceSiteMarket(value);
  }
  return DEFAULT_SITE_MARKET;
}

export function detectMarketFromHost(host: string | null | undefined): SiteMarket | null {
  if (!host) return null;
  const normalized = host.toLowerCase().split(":")[0]!;
  if (normalized === "jp" || normalized.startsWith("jp.")) return "jp";
  return null;
}
