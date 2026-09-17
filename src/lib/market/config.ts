import type { SiteMarket } from "./types";

export const MARKET_COOKIE = "gearcompare_market";

export const DEFAULT_SITE_MARKET: SiteMarket = "intl";

/** Hostnames that serve the Japan domestic edition. */
export const JP_SITE_HOSTS = new Set([
  "jp.pbprice.com",
  "jp.localhost",
  "jp.localhost:3000",
]);

export const MARKET_LABELS: Record<SiteMarket, string> = {
  intl: "海外版",
  jp: "日本版",
};

export const MARKET_SITE_NAMES: Record<SiteMarket, string> = {
  intl: "GearCompare",
  jp: "GearCompare 日本",
};

/** Public URLs for cross-linking between editions. */
export function getMarketPublicUrl(market: SiteMarket): string {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "https://www.pbprice.com";

  if (market === "jp") {
    try {
      const url = new URL(base);
      if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
        return `${url.protocol}//jp.localhost:${url.port || "3000"}`;
      }
      url.hostname = `jp.${url.hostname.replace(/^www\./, "")}`;
      return url.origin;
    } catch {
      return "https://jp.pbprice.com";
    }
  }

  return base;
}

export function parseSiteMarket(value: string | undefined | null): SiteMarket {
  if (value === "jp" || value === "intl") return value;
  return DEFAULT_SITE_MARKET;
}

export function detectMarketFromHost(host: string | null | undefined): SiteMarket | null {
  if (!host) return null;
  const normalized = host.toLowerCase().split(":")[0]!;
  if (normalized === "jp" || normalized.startsWith("jp.")) return "jp";
  return null;
}
