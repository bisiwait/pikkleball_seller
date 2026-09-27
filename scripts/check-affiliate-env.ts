#!/usr/bin/env node
/**
 * Compare local / CI env against the affiliate registry (Vercel Production checklist).
 *
 * Usage:
 *   npm run check:affiliate-env
 *   npm run check:affiliate-env -- --strict-intl
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  AFFILIATE_ENV_SPECS,
  intlProductionAffiliateSpecs,
  isSpecConfigured,
  type AffiliateEnvSpec,
} from "../src/lib/affiliate/env-registry";
import { isXPostingConfigured } from "../src/lib/share/x-poster";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const strictIntl = process.argv.includes("--strict-intl");

function statusLabel(spec: AffiliateEnvSpec): string {
  return isSpecConfigured(spec) ? "✓ set" : "✗ missing";
}

function printSection(title: string, specs: AffiliateEnvSpec[]) {
  console.log(`\n${title}`);
  console.log("-".repeat(title.length));

  for (const spec of specs) {
    const retailers = spec.retailers?.join(", ") ?? "—";
    console.log(
      `  ${statusLabel(spec).padEnd(10)} ${spec.envKey.padEnd(32)} ${retailers}`,
    );
    if (spec.vercelHint && !isSpecConfigured(spec)) {
      console.log(`             ↳ ${spec.vercelHint}`);
    }
    if (spec.companionEnvKeys?.length) {
      const missing = spec.companionEnvKeys.filter(
        (key) => !process.env[key]?.trim(),
      );
      if (missing.length > 0) {
        console.log(`             ↳ also needs: ${missing.join(", ")}`);
      }
    }
  }
}

console.log("Affiliate & ops env checklist (Vercel Production)");
console.log("=================================================");
console.log(
  "Copy values from Vercel → Project → Settings → Environment Variables",
);
console.log("Do not commit secrets. This script only checks presence.\n");

printSection(
  "海外版 (www.pbprice.com) — 送客",
  intlProductionAffiliateSpecs(),
);

printSection(
  "日本版 (jp.pbprice.com)",
  AFFILIATE_ENV_SPECS.filter((spec) => spec.scopes.includes("jp")),
);

printSection(
  "Cron / ops",
  AFFILIATE_ENV_SPECS.filter((spec) => spec.scopes.includes("ops")),
);

const xReady = isXPostingConfigured();
console.log("\nX auto-post (optional — intl edition disabled by default)");
console.log("-----------------------------------------------------------");
console.log(`  ${xReady ? "✓ ready" : "✗ incomplete"} OAuth credentials for /api/cron/social-post`);
console.log(
  "  Only used when NEXT_PUBLIC_INTL_EDITION_ENABLED=true and intl cron is enabled",
);

const requiredMissing = intlProductionAffiliateSpecs().filter(
  (spec) => spec.requiredIntlProduction && !isSpecConfigured(spec),
);

if (requiredMissing.length > 0) {
  console.log("\n⚠ Required for intl revenue (missing):");
  for (const spec of requiredMissing) {
    console.log(`  - ${spec.envKey} (${spec.description})`);
  }
}

if (strictIntl && requiredMissing.length > 0) {
  process.exit(1);
}

console.log("\nDone.");
