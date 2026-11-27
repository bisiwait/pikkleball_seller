import type { SiteMarket } from "@/lib/market/types";
import { getIndexNowKey } from "@/lib/seo/indexnow";
import { runIndexNowFromSitemap } from "@/lib/seo/indexnow-submit";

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
    mode?: string;
    added?: number;
    removed?: number;
  };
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

  const host = new URL(
    process.env.JP_SITE_URL?.trim() || "https://jp.pbprice.com",
  ).hostname;

  const run = await runIndexNowFromSitemap({ full: false });

  if (!run) {
    return {
      ok: true,
      indexNow: { configured: false, markets: [], reason: "indexnow_key_not_set" },
    };
  }

  const marketResult: MarketPingResult = {
    market: "jp",
    host,
    urlCount: run.submittedCount,
    ok: run.submit.ok,
    status: run.submit.status,
    error: run.submit.error,
  };

  return {
    ok: run.submit.ok,
    indexNow: {
      configured: true,
      markets: [marketResult],
      mode: run.mode,
      added: run.added,
      removed: run.removed,
    },
  };
}
