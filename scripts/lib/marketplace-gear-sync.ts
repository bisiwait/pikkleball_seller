/**
 * Shared gear-by-keyword marketplace search → gear_prices pipeline.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ExternalProductInput,
  MasterGearRecord,
} from "../../src/lib/matching/matcher";
import {
  processJpGearSearchMatches,
  printPipelineSummary,
  type DbRetailer,
  type JpGearSearchMatch,
  type RetailerPipelineStats,
} from "./retailer-pipeline";

export async function loadGearIdsWithRetailerPrice(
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

export async function loadPickleballGears(
  supabase: SupabaseClient,
): Promise<MasterGearRecord[]> {
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", "pickleball");

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  return (data ?? []) as MasterGearRecord[];
}

export async function loadRetailerByName(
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

export interface MarketplaceGearSyncInput {
  retailerName: string;
  stepLabel: string;
  search: (keyword: string) => Promise<ExternalProductInput[]>;
  buildKeywords: (gear: MasterGearRecord) => string[];
  pickMatch: (
    candidates: ExternalProductInput[],
    gear: MasterGearRecord,
    allGears: MasterGearRecord[],
  ) => { external: ExternalProductInput; score: number } | null;
  delayMs: number;
  keywordMax: number;
  limit: number | null;
  missingOnly: boolean;
  formatMatchLine: (gear: MasterGearRecord, external: ExternalProductInput) => string;
  sleep: (ms: number) => Promise<void>;
}

export async function syncMarketplaceByGearSearch(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  input: MarketplaceGearSyncInput,
): Promise<RetailerPipelineStats> {
  const retailer = await loadRetailerByName(supabase, input.retailerName);
  let targetGears = input.limit ? gears.slice(0, input.limit) : gears;

  if (input.missingOnly) {
    const existingGearIds = await loadGearIdsWithRetailerPrice(supabase, retailer.id);
    const before = targetGears.length;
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

    try {
      const keywords = input.buildKeywords(gear).slice(0, input.keywordMax);
      let picked: ReturnType<typeof input.pickMatch> = null;

      for (let keywordIndex = 0; keywordIndex < keywords.length; keywordIndex += 1) {
        if (keywordIndex > 0) {
          await input.sleep(input.delayMs);
        }

        const candidates = await input.search(keywords[keywordIndex]);
        picked = input.pickMatch(candidates, gear, gears);
        if (picked) break;
        if (candidates.length > 0) break;
      }

      if (picked) {
        matches.push({ gear, external: picked.external, score: picked.score });
        console.log(`  ✓ ${input.formatMatchLine(gear, picked.external)}`);
      } else {
        console.warn(`  ✗ ${gear.brand} ${gear.model} — no match`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`  ✗ ${gear.brand} ${gear.model}: ${message}`);
    }

    if (index < targetGears.length - 1) {
      await input.sleep(input.delayMs);
    }
  }

  const stats = await processJpGearSearchMatches(supabase, retailer, matches);
  printPipelineSummary(stats);
  return stats;
}
