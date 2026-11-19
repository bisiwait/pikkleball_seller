#!/usr/bin/env node
/**
 * Verify external product matching against gear master records.
 *
 * Usage:
 *   npm run test:matching
 *   npm run test:matching -- --db
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  extractThicknessMm,
  matchExternalProduct,
  variantTokensCompatible,
  type ExternalProductInput,
  type MasterGearRecord,
} from "../src/lib/matching/matcher";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const MOCK_DATA_FILE = "scripts/data/retailer-products.mock.json";

const SAMPLE_GEARS: MasterGearRecord[] = [
  {
    id: "sample-six-zero-dbd-16",
    brand: "Six Zero",
    model: "Double Black Diamond Control 16mm",
    slug: "six-zero-double-black-diamond-control-16mm",
    specs: { thickness_mm: 16, shape: "hybrid" },
  },
  {
    id: "sample-six-zero-dbd-14",
    brand: "Six Zero",
    model: "Double Black Diamond Control 14mm",
    slug: "six-zero-double-black-diamond-control-14mm",
    specs: { thickness_mm: 14, shape: "hybrid" },
  },
  {
    id: "sample-vatic-prism",
    brand: "Vatic Pro",
    model: "PRISM (14mm & 16mm) (Includes Paddle Cover) 16mm",
    slug: "vatic-pro-prism-14mm-16mm-includes-paddle-cover-16mm",
    specs: { thickness_mm: 16, shape: "hybrid" },
  },
  {
    id: "sample-honolulu-j2nfk",
    brand: "Honolulu",
    model: "SWORD & SHIELD J2NFK 16mm",
    slug: "honolulu-sword-shield-j2nfk-16mm",
    specs: { thickness_mm: 16, shape: "hybrid" },
  },
  {
    id: "sample-six-zero-ruby-14",
    brand: "Six Zero",
    model: "Ruby 14mm",
    slug: "six-zero-ruby-14mm",
    specs: { thickness_mm: 14, shape: "hybrid" },
  },
  {
    id: "sample-six-zero-coral-pro",
    brand: "Six Zero",
    model: "Coral Pro Hybrid 16mm",
    slug: "six-zero-coral-pro-hybrid-16mm",
    specs: { thickness_mm: 16, shape: "hybrid" },
  },
  {
    id: "sample-six-zero-coral",
    brand: "Six Zero",
    model: "Coral Hybrid 16mm",
    slug: "six-zero-coral-hybrid-16mm",
    specs: { thickness_mm: 16, shape: "hybrid" },
  },
];

function useDatabase(): boolean {
  return process.argv.includes("--db");
}

function loadMockProducts(): ExternalProductInput[] {
  const raw = readFileSync(resolve(process.cwd(), MOCK_DATA_FILE), "utf8");
  const parsed = JSON.parse(raw) as { products: ExternalProductInput[] };
  return parsed.products;
}

async function loadGearsFromDb(): Promise<MasterGearRecord[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", "pickleball");

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  return (data ?? []) as MasterGearRecord[];
}

function pad(text: string, width: number): string {
  return text.length >= width ? `${text.slice(0, width - 1)}…` : text.padEnd(width);
}

async function main() {
  const products = loadMockProducts();
  const gears = useDatabase() ? await loadGearsFromDb() : SAMPLE_GEARS;
  const source = useDatabase() ? "Supabase gears" : "built-in sample gears";

  console.log("Gear matching test");
  console.log("================");
  console.log(`Source: ${source} (${gears.length} records)\n`);

  console.log(
    `${pad("External title", 42)} ${pad("Match", 36)} Score Tier       Thick OK`,
  );
  console.log("-".repeat(110));

  let auto = 0;
  let candidate = 0;
  let unmatched = 0;

  for (const product of products) {
    const result = matchExternalProduct(product, gears);
    if (result.tier === "auto") auto += 1;
    else if (result.tier === "candidate") candidate += 1;
    else unmatched += 1;

    const matchLabel = result.gear
      ? `${result.gear.brand} / ${result.gear.model}`
      : "(none)";

    console.log(
      `${pad(product.title, 42)} ${pad(matchLabel, 36)} ${String(result.score).padStart(5)} ${result.tier.padEnd(12)} ${result.thicknessMatched ? "yes" : "NO"}`,
    );
  }

  console.log("\nSummary");
  console.log(`  Auto:       ${auto}`);
  console.log(`  Candidate:  ${candidate}`);
  console.log(`  Unmatched:  ${unmatched}`);

  const thicknessTrap = matchExternalProduct(
    {
      title: "SixZero DBD 14mm Raw Carbon Paddle",
      brand: "SixZero",
      price: 189.99,
      url: "https://example.com/trap",
    },
    gears.filter((g) => g.slug.includes("double-black-diamond-control-16")),
  );

  console.log("\nThickness guard (14mm listing vs 16mm master):");
  console.log(
    `  score=${thicknessTrap.score}, tier=${thicknessTrap.tier}, thicknessMatched=${thicknessTrap.thicknessMatched}`,
  );

  if (thicknessTrap.tier !== "unmatched" || thicknessTrap.score > 0) {
    console.error("Expected 14mm vs 16mm to be rejected.");
    process.exit(1);
  }

  const coralProMatch = matchExternalProduct(
    {
      title: "Six Zero Coral Pro Hybrid Pickleball Paddle",
      brand: "Six Zero",
      price: 220,
      url: "https://example.com/coral-pro",
    },
    SAMPLE_GEARS.filter((g) => g.slug.includes("coral")),
  );

  console.log("\nVariant guard (Coral Pro listing vs Coral Hybrid master):");
  console.log(
    `  score=${coralProMatch.score}, tier=${coralProMatch.tier}, match=${coralProMatch.gear?.slug ?? "none"}`,
  );

  if (
    coralProMatch.gear?.slug !== "six-zero-coral-pro-hybrid-16mm" ||
    coralProMatch.tier !== "auto"
  ) {
    console.error("Expected Coral Pro listing to match Coral Pro Hybrid gear.");
    process.exit(1);
  }

  const coralProVsHybrid = matchExternalProduct(
    {
      title: "Six Zero Coral Pro Hybrid Pickleball Paddle",
      brand: "Six Zero",
      price: 220,
      url: "https://example.com/coral-pro-trap",
    },
    SAMPLE_GEARS.filter((g) => g.slug === "six-zero-coral-hybrid-16mm"),
  );

  console.log("\nVariant guard (Coral Pro listing vs only Coral Hybrid in catalog):");
  console.log(`  score=${coralProVsHybrid.score}, tier=${coralProVsHybrid.tier}`);

  if (coralProVsHybrid.tier !== "unmatched" || coralProVsHybrid.score > 0) {
    console.error("Expected Coral Pro listing to reject Coral Hybrid-only catalog.");
    process.exit(1);
  }

  const wideMarketingTitle =
    "【正規代理店】シックスゼロ コーラル ワイドボディ 16mm ピックルボール パドル Six Zero Coral Widebody プロ仕様 USAP認定";
  const realProWideTitle =
    "シックスゼロ Coral Pro Widebody 16mm コーラルプロ ワイドボディ ピックルボール パドル";

  if (variantTokensCompatible(wideMarketingTitle, "Coral Pro 16mm")) {
    console.error("Expected プロ仕様 Widebody listing to reject Coral Pro.");
    process.exit(1);
  }
  if (variantTokensCompatible(wideMarketingTitle, "Coral Pro Widebody 16mm")) {
    console.error("Expected プロ仕様 Widebody listing to reject Coral Pro Widebody.");
    process.exit(1);
  }
  if (!variantTokensCompatible(wideMarketingTitle, "Coral Widebody 16mm")) {
    console.error("Expected プロ仕様 Widebody listing to match Coral Widebody.");
    process.exit(1);
  }
  if (!variantTokensCompatible(realProWideTitle, "Coral Pro Widebody 16mm")) {
    console.error("Expected Coral Pro Widebody listing to match Coral Pro Widebody.");
    process.exit(1);
  }

  const iconMaxTitle =
    "ダイアデム DIADEM ピックルボール パドル ICON IN MAX アイコンインフィニティマックス TPA011";
  if (variantTokensCompatible(iconMaxTitle, "Icon 16mm")) {
    console.error("Expected Icon Infinity Max listing to reject Icon 16mm.");
    process.exit(1);
  }

  const standard19 = extractThicknessMm(
    "WARRIOR BLUCORE STANDARD19 TPA019",
  );
  if (standard19 !== 19) {
    console.error(`Expected STANDARD19 to be 19mm, got ${standard19}`);
    process.exit(1);
  }

  console.log("\nAll checks passed.");
}

main().catch((error) => {
  console.error("Fatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
