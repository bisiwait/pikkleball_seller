#!/usr/bin/env node
/**
 * Summarize sync_audit rows for one run_id (operator smoke / full-sync checks).
 *
 * Usage:
 *   npm run sync:audit -- <run_id>
 *   npm run sync:audit -- --latest
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("Usage: npm run sync:audit -- <run_id> | --latest");
    process.exit(1);
  }

  const supabase = createAdminClient();
  let runId = arg;

  if (arg === "--latest") {
    const { data, error } = await supabase
      .from("sync_audit")
      .select("run_id, created_at")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) {
      console.log("No sync_audit rows yet.");
      return;
    }
    runId = data.run_id;
    console.log(`Latest run_id: ${runId} (${data.created_at})\n`);
  }

  const { data: summary, error: sumErr } = await supabase
    .from("sync_audit")
    .select("retailer, api_status, reject_reason, outcome, api_error_code")
    .eq("run_id", runId);
  if (sumErr) throw new Error(sumErr.message);

  const counts = new Map<string, number>();
  for (const row of summary ?? []) {
    const key = [
      row.retailer,
      row.outcome,
      row.api_status,
      row.reject_reason ?? "-",
      row.api_error_code ?? "-",
    ].join("\t");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  console.log("retailer\toutcome\tapi_status\treject_reason\tapi_error_code\tcount");
  for (const [key, count] of [...counts.entries()].sort()) {
    console.log(`${key}\t${count}`);
  }

  const rakutenErrors = (summary ?? []).filter(
    (r) =>
      r.retailer === "楽天市場" &&
      r.api_status === "error" &&
      r.reject_reason === "api_error",
  );
  console.log(`\n楽天 api_error rows: ${rakutenErrors.length} / ${(summary ?? []).filter((r) => r.retailer === "楽天市場").length}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});