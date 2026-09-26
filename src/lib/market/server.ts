import { cookies, headers } from "next/headers";
import {
  DEFAULT_SITE_MARKET,
  MARKET_COOKIE,
  coerceSiteMarket,
  detectMarketFromHost,
  parseSiteMarket,
} from "./config";
import type { SiteMarket } from "./types";

function readEnvMarket(): SiteMarket | null {
  const value = process.env.NEXT_PUBLIC_SITE_MARKET?.trim();
  if (!value) return null;
  return parseSiteMarket(value);
}

export async function getSiteMarket(): Promise<SiteMarket> {
  const envMarket = readEnvMarket();
  if (envMarket) return envMarket;

  const headerStore = await headers();
  const hostMarket = detectMarketFromHost(headerStore.get("host"));
  if (hostMarket) return hostMarket;

  const cookieStore = await cookies();
  const fromCookie = parseSiteMarket(cookieStore.get(MARKET_COOKIE)?.value);
  return coerceSiteMarket(fromCookie ?? DEFAULT_SITE_MARKET);
}

export { DEFAULT_SITE_MARKET };
