#!/usr/bin/env node
/**
 * Sync Japan affiliate retailer prices in order:
 *   Amazon.co.jp → 楽天市場 → Yahoo!ショッピング
 *
 * Usage:
 *   npm run sync:jp
 *   npm run sync:jp -- --limit 20
 *   npm run sync:jp -- --retailer "Amazon.co.jp"
 *   npm run sync:jp -- --missing-only
 *   npm run sync:jp -- --force
 *
 * See docs/JP_PRICE_SYNC.md for env vars and local full sync.
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../src/lib/matching/matcher";
import {
  AMAZON_API_DELAY_MS,
  JP_SEARCH_KEYWORD_MAX,
  JP_SYNC_RETAILER_ORDER,
  RAKUTEN_API_DELAY_MS,
  YAHOO_API_DELAY_MS,
} from "./lib/jp-price-sync/constants";
import {
  resolveAmazonPaApiConfig,
  searchAmazonJpProducts,
} from "./lib/jp-price-sync/amazon-paapi";
import {
  loadAmazonJpRetailerId,
  loadGearsWithOtherJpPrices,
  upsertAmazonJpSearchLinks,
} from "./lib/jp-price-sync/amazon-search-links";
import {
  buildJpSearchKeywords,
  buildJpSearchKeyword,
  diagnoseJpGearSearch,
  pickBestListingMatch,
  sleep,
} from "./lib/jp-price-sync/gear-search";
import {
  resolveRakutenApiConfig,
  searchRakutenProducts,
} from "./lib/jp-price-sync/rakuten-search";
import {
  resolveYahooShoppingAppId,
  searchYahooShoppingProducts,
} from "./lib/jp-price-sync/yahoo-search";
import {
  createEmptyPipelineStats,
  printGrandSummary,
  printPipelineSummary,
  processJpGearSearchMatches,
  type DbRetailer,
  type JpGearSearchMatch,
  type RetailerPipelineStats,
} from "./lib/retailer-pipeline";
import {
  createSyncRunId,
  parseApiErrorCode,
  SyncAuditWriter,
} from "./lib/jp-price-sync/sync-audit";
import { createAdminClient } from "./lib/supabase-admin";
import { runIndexNowAfterBatch } from "./lib/indexnow-after-sync";
import { revalidateSiteCache } from "./lib/revalidate-site";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

interface SyncOptions {
  limit: number | null;
  retailers: string[];
  /** Skip gears that already have a price row for the target retailer. */
  missingOnly: boolean;
}

function parseLimit(): number | null {
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--limit" && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return null;
}

function parseRetailerFilters(): string[] {
  const names: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--retailer" && process.argv[i + 1]) {
      names.push(process.argv[i + 1]);
    }
  }
  return names;
}

function resolveSyncOptions(): SyncOptions {
  const filters = parseRetailerFilters();
  const retailers =
    filters.length > 0
      ? JP_SYNC_RETAILER_ORDER.filter((name) => filters.includes(name))
      : [...JP_SYNC_RETAILER_ORDER];

  if (filters.length > 0 && retailers.length === 0) {
    throw new Error(
      `Unknown --retailer filter. Allowed: ${JP_SYNC_RETAILER_ORDER.join(", ")}`,
    );
  }

  const force = process.argv.includes("--force");
  const missingOnly = force ? false : process.argv.includes("--missing-only");

  return { limit: parseLimit(), retailers, missingOnly };
}

async function loadGearIdsWithRetailerPrice(
  supabase: SupabaseClient,
  retailerId: string,
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("gear_prices")
    .select("gear_id")
    .eq("retailer_id", retailerId);

  if (error) {
    throw new Error(`Failed to load existing prices: ${error.message}`);
  }

  return new Set((data ?? []).map((row) => row.gear_id as string));
}

async function loadGears(supabase: SupabaseClient): Promise<MasterGearRecord[]> {
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", SPORT_ID);

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  return (data ?? []) as MasterGearRecord[];
}

async function loadRetailerByName(
  supabase: SupabaseClient,
  name: string,
): Promise<DbRetailer> {
  const { data, error } = await supabase
    .from("retailers")
    .select("id, name, discount_rate")
    .eq("name", name)
    .maybeSingle();

  if (error) {
    throw new Error(`Retailer lookup failed for ${name}: ${error.message}`);
  }

  if (!data) {
    throw new Error(`Retailer not found: "${name}". Run npm run seed:retailers first.`);
  }

  return data as DbRetailer;
}

async function searchWithRateLimitRetry<T>(search: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await search();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes("429") || attempt === 3) throw error;
      await sleep(6000 * (attempt + 1));
    }
  }

  throw new Error("Rakuten search failed: HTTP 429");
}

async function syncMarketplaceByGearSearch(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  audit: SyncAuditWriter,
  input: {
    retailerName: string;
    stepLabel: string;
    search: (keyword: string) => Promise<import("../src/lib/matching/matcher").ExternalProductInput[]>;
    delayMs: number;
    limit: number | null;
    missingOnly: boolean;
  },
): Promise<RetailerPipelineStats> {
  const retailer = await loadRetailerByName(supabase, input.retailerName);
  let targetGears = input.limit ? gears.slice(0, input.limit) : gears;

  if (input.missingOnly) {
    const existingGearIds = await loadGearIdsWithRetailerPrice(supabase, retailer.id);
    const before = targetGears.length;
    const skippedGears = targetGears.filter((gear) => existingGearIds.has(gear.id));
    for (const gear of skippedGears) {
      audit.queue({
        run_id: audit.runId,
        gear_id: gear.id,
        slug: gear.slug,
        retailer: input.retailerName,
        keywords_tried: [],
        api_status: "skipped",
        api_error_code: null,
        candidates_count: null,
        best_score: null,
        best_title: null,
        reject_reason: "existing_price_row",
        outcome: "skipped",
      });
    }
    targetGears = targetGears.filter((gear) => !existingGearIds.has(gear.id));
    const skipped = before - targetGears.length;
    if (skipped > 0) {
      console.log(`  Skipping ${skipped} gears with existing ${input.retailerName} prices`);
    }
  }

  const matches: JpGearSearchMatch[] = [];

  console.log(
    `\n${input.stepLabel} ${input.retailerName} — searching ${targetGears.length} gears`,
  );

  for (let index = 0; index < targetGears.length; index += 1) {
    const gear = targetGears[index];

    if (index > 0 && index % 50 === 0) {
      console.log(`  … ${index}/${targetGears.length} processed`);
    }

    const keywords = buildJpSearchKeywords(gear).slice(0, JP_SEARCH_KEYWORD_MAX);
    let picked: ReturnType<typeof pickBestListingMatch> = null;
    let lastDiagnosis: ReturnType<typeof diagnoseJpGearSearch> | null = null;
    let maxCandidates = 0;

    try {
      for (let keywordIndex = 0; keywordIndex < keywords.length; keywordIndex += 1) {
        if (keywordIndex > 0) {
          await sleep(input.delayMs);
        }

        const candidates = await searchWithRateLimitRetry(() =>
          input.search(keywords[keywordIndex]),
        );
        maxCandidates = Math.max(maxCandidates, candidates.length);
        const diagnosis = diagnoseJpGearSearch(candidates, gear, gears);
        lastDiagnosis = diagnosis;
        picked = diagnosis.picked;
        if (picked) break;
      }

      if (picked) {
        matches.push({ gear, external: picked.external, score: picked.score });
        audit.queue({
          run_id: audit.runId,
          gear_id: gear.id,
          slug: gear.slug,
          retailer: input.retailerName,
          keywords_tried: keywords,
          api_status: "ok",
          candidates_count: lastDiagnosis?.candidatesCount ?? maxCandidates,
          best_score: picked.score,
          best_title: picked.external.title,
          reject_reason: null,
          outcome: "written",
        });
        console.log(
          `  ✓ ${gear.brand} ${gear.model} — ¥${picked.external.price.toLocaleString("ja-JP")}`,
        );
      } else {
        const diag = lastDiagnosis;
        const isNoSearch = maxCandidates === 0;
        audit.queue({
          run_id: audit.runId,
          gear_id: gear.id,
          slug: gear.slug,
          retailer: input.retailerName,
          keywords_tried: keywords,
          api_status: "ok",
          candidates_count: maxCandidates,
          best_score: diag?.bestScore ?? null,
          best_title: diag?.bestTitle ?? null,
          reject_reason: diag?.rejectReason ?? "no_results",
          outcome: isNoSearch ? "no_search" : "rejected",
        });
        console.warn(`  ✗ ${gear.brand} ${gear.model} — no match`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      audit.queue({
        run_id: audit.runId,
        gear_id: gear.id,
        slug: gear.slug,
        retailer: input.retailerName,
        keywords_tried: keywords,
        api_status: "error",
        api_error_code: parseApiErrorCode(message),
        candidates_count: maxCandidates,
        best_score: lastDiagnosis?.bestScore ?? null,
        best_title: lastDiagnosis?.bestTitle ?? null,
        reject_reason: "api_error",
        outcome: "no_search",
      });
      console.error(`  ✗ ${gear.brand} ${gear.model}: ${message}`);
    }

    if (index < targetGears.length - 1) {
      await sleep(input.delayMs);
    }
  }

  const stats = await processJpGearSearchMatches(supabase, retailer, matches);
  printPipelineSummary(stats);
  return stats;
}

async function syncAmazonJp(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  audit: SyncAuditWriter,
  options: Pick<SyncOptions, "limit" | "missingOnly">,
): Promise<RetailerPipelineStats> {
  const { limit, missingOnly } = options;
  const config = resolveAmazonPaApiConfig();
  if (!config) {
    const affiliateTag = (process.env.AFFILIATE_AMAZON_JP_TAG ?? "").trim();
    if (!affiliateTag) {
      const stats = createEmptyPipelineStats("Amazon.co.jp");
      stats.skippedScrape = 1;
      const scope = limit ? gears.slice(0, limit) : gears;
      audit.queueRetailerEnvSkip(scope, "Amazon.co.jp", "AFFILIATE_AMAZON_JP_TAG");
      console.log(
        "\n⚠ Amazon.co.jp skipped — set AFFILIATE_AMAZON_JP_TAG (PA-API keys optional until full approval)",
      );
      return stats;
    }

    console.log(
      "\n[1/3] Amazon.co.jp — PA-API unavailable, bootstrapping search affiliate links",
    );

    const amazonRetailerId = await loadAmazonJpRetailerId(supabase);
    const candidates = await loadGearsWithOtherJpPrices(supabase);
    const targetGears = limit ? candidates.slice(0, limit) : candidates;

    const upserted = await upsertAmazonJpSearchLinks(supabase, targetGears, amazonRetailerId, {
      onPlaceholder: (gear) => {
        audit.queue({
          run_id: audit.runId,
          gear_id: gear.id,
          slug: gear.slug,
          retailer: "Amazon.co.jp",
          keywords_tried: [buildJpSearchKeyword(gear)],
          api_status: "skipped",
          api_error_code: "pa_api_unavailable",
          candidates_count: 0,
          best_score: null,
          best_title: null,
          reject_reason: "pa_api_unavailable",
          outcome: "written_placeholder",
        });
      },
    });

    const stats = createEmptyPipelineStats("Amazon.co.jp");
    stats.total = targetGears.length;
    stats.pricesUpdated = upserted;
    stats.autoMatched = upserted;
    printPipelineSummary(stats);
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, audit, {
    retailerName: "Amazon.co.jp",
    stepLabel: "[1/3]",
    search: (keyword) => searchAmazonJpProducts(keyword, config),
    delayMs: AMAZON_API_DELAY_MS,
    limit,
    missingOnly,
  });
}

async function syncRakuten(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  audit: SyncAuditWriter,
  options: Pick<SyncOptions, "limit" | "missingOnly">,
): Promise<RetailerPipelineStats> {
  const { limit, missingOnly } = options;
  const rakutenConfig = resolveRakutenApiConfig();
  if (!rakutenConfig) {
    const stats = createEmptyPipelineStats("楽天市場");
    stats.skippedScrape = 1;
    const scope = limit ? gears.slice(0, limit) : gears;
    audit.queueRetailerEnvSkip(
      scope,
      "楽天市場",
      "RAKUTEN_APPLICATION_ID+RAKUTEN_ACCESS_KEY",
    );
    console.log(
      "\n⚠ 楽天市場 skipped — set RAKUTEN_APPLICATION_ID and RAKUTEN_ACCESS_KEY",
    );
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, audit, {
    retailerName: "楽天市場",
    stepLabel: "[2/3]",
    search: (keyword) => searchRakutenProducts(keyword, rakutenConfig),
    delayMs: RAKUTEN_API_DELAY_MS,
    limit,
    missingOnly,
  });
}

async function syncYahooShopping(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  audit: SyncAuditWriter,
  options: Pick<SyncOptions, "limit" | "missingOnly">,
): Promise<RetailerPipelineStats> {
  const { limit, missingOnly } = options;
  const appId = resolveYahooShoppingAppId();
  if (!appId) {
    const stats = createEmptyPipelineStats("Yahoo!ショッピング");
    stats.skippedScrape = 1;
    const scope = limit ? gears.slice(0, limit) : gears;
    audit.queueRetailerEnvSkip(scope, "Yahoo!ショッピング", "YAHOO_SHOPPING_APP_ID");
    console.log("\n⚠ Yahoo!ショッピング skipped — set YAHOO_SHOPPING_APP_ID");
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, audit, {
    retailerName: "Yahoo!ショッピング",
    stepLabel: "[3/3]",
    search: (keyword) => searchYahooShoppingProducts(keyword, appId),
    delayMs: YAHOO_API_DELAY_MS,
    limit,
    missingOnly,
  });
}

async function main() {
  console.log("Sync Japan affiliate retailer prices");
  console.log("Order: Amazon.co.jp → 楽天市場 → Yahoo!ショッピング");
  console.log("===============================================");

  const options = resolveSyncOptions();
  const supabase = createAdminClient();
  const runId = createSyncRunId();
  const audit = new SyncAuditWriter(supabase, runId);

  console.log(`sync_audit run_id: ${runId}`);

  const gears = await loadGears(supabase);

  console.log(`Loaded ${gears.length} paddle gears`);
  if (options.limit) {
    console.log(`API search limit: ${options.limit} gears per marketplace`);
  }
  if (options.missingOnly) {
    console.log("Missing-only mode: skipping gears with existing retailer prices");
  }

  const allStats: RetailerPipelineStats[] = [];

  try {
    for (const retailerName of options.retailers) {
      if (retailerName === "Amazon.co.jp") {
        allStats.push(await syncAmazonJp(supabase, gears, audit, options));
        continue;
      }
      if (retailerName === "楽天市場") {
        allStats.push(await syncRakuten(supabase, gears, audit, options));
        continue;
      }
      if (retailerName === "Yahoo!ショッピング") {
        allStats.push(await syncYahooShopping(supabase, gears, audit, options));
      }
    }

    printGrandSummary(allStats);
    await revalidateSiteCache();
    await runIndexNowAfterBatch();
  } finally {
    await audit.flush();
    console.log(`sync_audit flushed for run_id ${runId}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});