import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { variantTokensCompatible } from "../src/lib/matching/matcher";
import { JP_LISTING_AUTO_MIN_SCORE } from "./lib/jp-price-sync/constants";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });

type JoinedGear = { model: string; brand: string; slug: string };

function joinedGear(raw: unknown): JoinedGear | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const first = raw[0];
    return first && typeof first === "object" ? (first as JoinedGear) : null;
  }
  return raw as JoinedGear;
}

function rakutenItemPath(url: string | null | undefined): string | null {
  if (!url) return null;
  const direct = url.match(/item\.rakuten\.co\.jp\/[\w-]+\/[\w-]+/i)?.[0];
  if (direct) return direct.toLowerCase();

  try {
    const parsed = new URL(url);
    const wrapped = parsed.searchParams.get("pc");
    if (wrapped) return rakutenItemPath(wrapped);
  } catch {
    return null;
  }

  return null;
}

async function main() {
  const supabase = createAdminClient();
  const { data: retailer, error: retailerError } = await supabase
    .from("retailers")
    .select("id, name")
    .eq("name", "楽天市場")
    .maybeSingle();

  if (retailerError || !retailer) {
    throw new Error(retailerError?.message ?? "Rakuten retailer not found");
  }

  const { data: mappings, error } = await supabase
    .from("retailer_product_mappings")
    .select(
      "id, gear_id, external_title, external_url, match_score, gears(model, brand, slug)",
    )
    .eq("retailer_id", retailer.id);

  if (error) {
    throw new Error(error.message);
  }

  const invalid = (mappings ?? []).filter((row) => {
    const gear = joinedGear(row.gears);
    if (!gear || !row.external_title) return false;
    if (typeof row.match_score === "number" && row.match_score < JP_LISTING_AUTO_MIN_SCORE) {
      return true;
    }
    return !variantTokensCompatible(row.external_title, gear.model);
  });

  console.log(`Invalid Rakuten mappings: ${invalid.length} / ${mappings?.length ?? 0}`);

  for (const row of invalid.slice(0, 30)) {
    const gear = joinedGear(row.gears);
    if (!gear) continue;
    console.log(`  - ${gear.brand} ${gear.model} ← ${row.external_title.slice(0, 70)}`);
  }
  if (invalid.length > 30) {
    console.log(`  ... and ${invalid.length - 30} more`);
  }

  const urlMismatches = (mappings ?? []).filter((row) => {
    const gear = joinedGear(row.gears);
    if (!gear || !row.external_title || !row.external_url) return false;
    if (!variantTokensCompatible(row.external_title, gear.model)) return false;
    return true;
  });

  let reconcileCount = 0;
  for (const row of urlMismatches) {
    const { data: price } = await supabase
      .from("gear_prices")
      .select("id, product_url")
      .eq("gear_id", row.gear_id)
      .eq("retailer_id", retailer.id)
      .maybeSingle();

    if (!price?.product_url || !row.external_url) continue;

    const mappedPath = rakutenItemPath(row.external_url);
    const pricePath = rakutenItemPath(price.product_url);
    if (mappedPath && pricePath && mappedPath !== pricePath) {
      reconcileCount += 1;
      const gear = joinedGear(row.gears);
      if (!gear) continue;
      console.log(`  URL mismatch: ${gear.brand} ${gear.model}`);
      console.log(`    price: ${pricePath}`);
      console.log(`    map:   ${mappedPath}`);

      if (process.argv.includes("--apply")) {
        await supabase
          .from("gear_prices")
          .update({
            product_url: row.external_url,
            last_checked_at: new Date().toISOString(),
          })
          .eq("id", price.id);
      }
    }
  }

  if (reconcileCount === 0) {
    console.log("\nNo Rakuten price URL mismatches against valid mappings.");
  } else if (!process.argv.includes("--apply")) {
    console.log(`\n${reconcileCount} price URL mismatch(es). Re-run with --apply to fix.`);
  } else {
    console.log(`\nReconciled ${reconcileCount} gear_prices row(s) from mappings.`);
  }

  if (!process.argv.includes("--apply")) {
    if (invalid.length > 0) {
      console.log("\nDry run only. Re-run with --apply to delete invalid rows.");
    }
    return;
  }

  for (const row of invalid) {
    const gearId = row.gear_id as string;
    await supabase.from("retailer_product_mappings").delete().eq("id", row.id);
    await supabase
      .from("gear_prices")
      .delete()
      .eq("gear_id", gearId)
      .eq("retailer_id", retailer.id);
  }

  if (invalid.length > 0) {
    console.log(`\nDeleted ${invalid.length} invalid mapping(s) and related gear_prices rows.`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
