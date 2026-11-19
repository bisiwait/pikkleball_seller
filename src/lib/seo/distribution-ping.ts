import { getMarketPublicUrl } from "@/lib/market/config";
import type { SiteMarket } from "@/lib/market/types";
import { getIndexNowKey, submitIndexNow } from "@/lib/seo/indexnow";
import { JP_BRAND_PAGES } from "@/lib/seo/jp-brand-pages";
import { JP_GUIDES } from "@/lib/seo/jp-guides";
import { fetchPickleballSitemapGears } from "@/lib/seo/sitemap-gears";

const STATIC_PATHS = [
  "/",
  "/pickleball",
  "/pickleball/deals",
  "/pickleball/compare",
  "/pickleball/brand",
  "/pickleball/guide",
  "/pickleball/guide/unyou",
  "/pickleball/list",
  ...JP_BRAND_PAGES.map((page) => `/pickleball/brand/${page.slug}`),
  ...JP_GUIDES.map((guide) => `/pickleball/guide/${guide.slug}`),
  "/feed/deals.xml",
];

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

  const gears = await fetchPickleballSitemapGears();
  for (const gear of gears) {
    urls.add(`${origin}/pickleball/${gear.slug}`);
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

  const markets: SiteMarket[] = ["jp"];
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
