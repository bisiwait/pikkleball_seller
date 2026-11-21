#!/usr/bin/env node
/**
 * Fail CI/local check if runtime code imports batch-only price sync or matching.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const RUNTIME_ROOTS = ["src/app", "src/components", "src/lib"];
const SKIP_UNDER_LIB = ["src/lib/matching"];

const FORBIDDEN_IMPORT_PATTERNS: RegExp[] = [
  /from\s+["'][^"']*scripts\/lib\/jp-price-sync/,
  /from\s+["'][^"']*scripts\/lib\/intl-price-sync/,
  /from\s+["'][^"']*scripts\/lib\/retailer-scrapers/,
  /from\s+["'][^"']*scripts\/lib\/retailer-pipeline/,
  /from\s+["']@\/lib\/matching\/matcher["']/,
  /require\(\s*["'][^"']*matching\/matcher["']\s*\)/,
];

const FORBIDDEN_CALL_PATTERNS: RegExp[] = [
  /\bsearchAmazonJpProducts\b/,
  /\bsearchRakutenProducts\b/,
  /\bsearchYahooShoppingProducts\b/,
  /\bpickBestListingMatch\b/,
  /\bprocessJpGearSearchMatches\b/,
  /\.from\(\s*["']gear_prices["']\s*\)\s*\.\s*(upsert|insert|update)\b/,
];

function walk(dir: string, files: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = relative(ROOT, full).replace(/\\/g, "/");
    if (SKIP_UNDER_LIB.some((skip) => rel.startsWith(skip))) continue;
    const st = statSync(full);
    if (st.isDirectory()) walk(full, files);
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith(".test.ts")) files.push(full);
  }
  return files;
}

function collectRuntimeFiles(): string[] {
  const files: string[] = [];
  for (const root of RUNTIME_ROOTS) {
    const abs = join(ROOT, root);
    try {
      walk(abs, files);
    } catch {
      /* missing dir */
    }
  }
  return files;
}

function main(): void {
  const violations: string[] = [];

  for (const file of collectRuntimeFiles()) {
    const rel = relative(ROOT, file).replace(/\\/g, "/");
    const text = readFileSync(file, "utf8");

    for (const pattern of FORBIDDEN_IMPORT_PATTERNS) {
      if (pattern.test(text)) {
        violations.push(`${rel}: forbidden import (${pattern.source})`);
      }
    }
    for (const pattern of FORBIDDEN_CALL_PATTERNS) {
      if (pattern.test(text)) {
        violations.push(`${rel}: forbidden call (${pattern.source})`);
      }
    }
  }

  if (violations.length > 0) {
    console.error("Price sync boundary violations:\n");
    for (const line of violations) console.error(`  - ${line}`);
    console.error("\nSee docs/PRICE_SYNC_ARCHITECTURE.md");
    process.exit(1);
  }

  console.log(
    `OK: ${collectRuntimeFiles().length} runtime files — no batch price sync in request path.`,
  );
}

main();