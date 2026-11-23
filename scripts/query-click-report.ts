#!/usr/bin/env node
/**
 * Aggregate click_events: daily × page type × gear × marketplace × kind.
 *
 * Usage:
 *   npm run clicks:report
 *   npm run clicks:report -- --days 28
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { createAdminClient } from "./lib/supabase-admin";
import {
  pageTypeFromSourcePath,
  type ClickPageType,
} from "../src/lib/analytics/click-event-fields";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

function parseDays(argv: string[]): number {
  const idx = argv.indexOf("--days");
  if (idx === -1) return 7;
  const raw = argv[idx + 1];
  const n = Number(raw);
  if (!raw || !Number.isFinite(n) || n < 1 || n > 366) {
    throw new Error("Usage: npm run clicks:report -- [--days N]");
  }
  return Math.floor(n);
}

function jstDayKey(iso: string): string {
  const d = new Date(iso);
  const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10);
}

async function main() {
  const days = parseDays(process.argv.slice(2));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("click_events")
    .select("created_at, kind, gear_slug, marketplace, source_path")
    .gte("created_at", since)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const rows = data ?? [];
  console.log(`click_events since ${since.slice(0, 10)} (${days}d): ${rows.length} row(s)\n`);

  if (rows.length === 0) {
    console.log("(no clicks in range)");
    return;
  }

  type Key = string;
  const counts = new Map<Key, number>();

  for (const row of rows) {
    const day = jstDayKey(row.created_at);
    const pageType: ClickPageType = pageTypeFromSourcePath(row.source_path ?? "");
    const gear = row.gear_slug ?? "(none)";
    const mp = row.marketplace ?? "(none)";
    const key = [day, pageType, gear, row.kind, mp].join("\t");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  console.log("day_jst\tpage_type\tgear_slug\tkind\tmarketplace\tclicks");
  for (const [key, count] of [...counts.entries()].sort((a, b) => {
    const dayA = a[0].split("\t")[0] ?? "";
    const dayB = b[0].split("\t")[0] ?? "";
    if (dayA !== dayB) return dayB.localeCompare(dayA);
    return b[1] - a[1];
  })) {
    console.log(`${key}\t${count}`);
  }

  const byKind = new Map<string, number>();
  for (const row of rows) {
    byKind.set(row.kind, (byKind.get(row.kind) ?? 0) + 1);
  }
  console.log("\nTotals by kind:");
  for (const [kind, n] of [...byKind.entries()].sort()) {
    console.log(`  ${kind}: ${n}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});