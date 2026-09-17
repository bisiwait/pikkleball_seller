#!/usr/bin/env node
/**
 * Remove non-paddle rows from the pickleball catalog (apparel, bags, accessories).
 *
 * Usage:
 *   npm run db:prune-non-paddles          # dry run
 *   npm run db:prune-non-paddles -- --apply
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { isPickleballPaddleGear } from "../src/lib/catalog/paddle-listing";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const APPLY = process.argv.includes("--apply");

async function main() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", "pickleball");

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  const rows = data ?? [];
  const toRemove = rows.filter((row) => !isPickleballPaddleGear(row));

  console.log(`Pickleball gears: ${rows.length}`);
  console.log(`Non-paddle rows:  ${toRemove.length}`);
  console.log(`Paddle rows:      ${rows.length - toRemove.length}`);
  console.log("");

  for (const row of toRemove.slice(0, 40)) {
    console.log(`  - ${row.slug} (${row.brand} ${row.model})`);
  }
  if (toRemove.length > 40) {
    console.log(`  ... and ${toRemove.length - 40} more`);
  }

  if (!APPLY) {
    console.log("\nDry run only. Re-run with --apply to delete these gears.");
    return;
  }

  if (toRemove.length === 0) {
    console.log("\nNothing to delete.");
    return;
  }

  const ids = toRemove.map((row) => row.id);
  const { error: deleteError } = await supabase.from("gears").delete().in("id", ids);

  if (deleteError) {
    throw new Error(`Delete failed: ${deleteError.message}`);
  }

  console.log(`\nDeleted ${ids.length} non-paddle gear rows.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
