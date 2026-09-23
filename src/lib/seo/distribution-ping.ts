import { getPickleballCatalogForMarket } from "@/lib/data/gears";
import { getMarketPublicUrl } from "@/lib/market/config";
import type { SiteMarket } from "@/lib/market/types";
import { pickDealsForMarket } from "@/lib/share/deal-picks";
import { getIndexNowKey, submitIndexNow } from "@/lib/seo/indexnow";

const STATIC_PATHS = [
  "/",
  "/pickleball",
  "/pickleball/deals",
  "/pickleball/compare",
  "/feed/deals.xml",
] as const;

const DEAL_PRODUCT_LIMIT = 15;

export interface MarketPingResult {
  market: SiteMarket;
  host: string;
  urlCount: number;
  ok: boolean;
  status: number;
  error?: string;
}

export interface DistributionPingResult {
  ok: boolean;
  indexNow: {
    configured: boolean;
    markets: MarketPingResult[];
    reason?: string;
  };
}

export async function buildDistributionUrls(
  market: SiteMarket,
): Promise<string[]> {
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const urls = new Set<string>();

  for (const path of STATIC_PATHS) {
    urls.add(`${origin}${path}`);
  }

  const gears = await getPickleballCatalogForMarket(market);
  const { picks } = pickDealsForMarket(gears, market, DEAL_PRODUCT_LIMIT);

  for (const pick of picks) {
    urls.add(`${origin}/pickleball/${pick.gear.slug}`);
  }

  return [...urls];
}

export async function runDistributionPing(): Promise<DistributionPingResult> {
  const key = getIndexNowKey();

  if (!key) {
    return {
      ok: true,
      indexNow: {
        configured: false,
        markets: [],
        reason: "indexnow_key_not_set",
      },
    };
  }

  const markets: SiteMarket[] = ["jp", "intl"];
  const results: MarketPingResult[] = [];

  for (const market of markets) {
    const urls = await buildDistributionUrls(market);
    const host = new URL(getMarketPublicUrl(market)).hostname;
    const submit = await submitIndexNow({ host, key, urls });

    results.push({
      market,
      host,
      urlCount: submit.urlCount,
      ok: submit.ok,
      status: submit.status,
      error: submit.error,
    });
  }

  return {
    ok: results.every((result) => result.ok),
    indexNow: {
      configured: true,
      markets: results,
    },
  };
}
