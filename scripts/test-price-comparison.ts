#!/usr/bin/env node
/**
 * Compare gear prices across retailers (Skyscanner-style lowest price check).
 *
 * Usage:
 *   npm run test:comparison
 *   npm run test:comparison -- --slug six-zero-double-black-diamond-16mm
 *   npm run test:comparison -- --model "Double Black Diamond 16mm"
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

interface GearRow {
  id: string;
  brand: string;
  model: string;
  slug: string;
}

interface PriceRow {
  raw_price: number;
  effective_price: number;
  in_stock: boolean;
  product_url: string;
  last_checked_at: string;
  retailers: { name: string; coupon_code: string | null; discount_rate: number | null } | null;
}

function parseArg(flag: string): string | null {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || !process.argv[idx + 1]) return null;
  return process.argv[idx + 1];
}

function pad(text: string, width: number): string {
  if (text.length >= width) return `${text.slice(0, width - 1)}…`;
  return text.padEnd(width);
}

function formatMoney(value: number): string {
  return `$${value.toFixed(2)}`;
}

async function findGear(
  slug: string | null,
  modelQuery: string | null,
): Promise<GearRow> {
  const supabase = createAdminClient();

  if (slug) {
    const { data, error } = await supabase
      .from("gears")
      .select("id, brand, model, slug")
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error(`Gear not found for slug: ${slug}`);
    return data as GearRow;
  }

  const query = modelQuery ?? "Double Black Diamond 16mm";
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug")
    .ilike("model", `%${query}%`)
    .order("model")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error(`Gear not found for model query: ${query}`);
  return data as GearRow;
}

async function loadPrices(gearId: string): Promise<PriceRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("gear_prices")
    .select(
      "raw_price, effective_price, in_stock, product_url, last_checked_at, retailers(name, coupon_code, discount_rate)",
    )
    .eq("gear_id", gearId)
    .order("effective_price", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as PriceRow[];
}

async function main() {
  const slug = parseArg("--slug");
  const model = parseArg("--model");

  const gear = await findGear(slug, model);
  const prices = await loadPrices(gear.id);

  console.log("Price comparison");
  console.log("================");
  console.log(`${gear.brand} — ${gear.model}`);
  console.log(`slug: ${gear.slug}`);
  console.log(`offers: ${prices.length}\n`);

  if (prices.length === 0) {
    console.warn("No gear_prices rows found for this paddle.");
    process.exit(1);
  }

  const inStockPrices = prices.filter((p) => p.in_stock);
  const lowest = inStockPrices[0] ?? prices[0];
  const lowestEffective = lowest.effective_price;

  const header = [
    pad("Retailer", 28),
    pad("Raw", 10),
    pad("Effective", 12),
    pad("Stock", 8),
    pad("Coupon", 10),
    "Flags",
  ].join(" ");
  console.log(header);
  console.log("-".repeat(header.length + 10));

  for (const row of prices) {
    const retailerName = row.retailers?.name ?? "(unknown)";
    const coupon = row.retailers?.coupon_code ?? "—";
    const flags: string[] = [];

    if (row.effective_price === lowestEffective && row.in_stock) {
      flags.push("LOWEST");
    }
    if (!row.in_stock) {
      flags.push("OOS");
    }
    if (row.retailers?.discount_rate) {
      flags.push(`${Math.round(row.retailers.discount_rate * 100)}% OFF`);
    }

    console.log(
      [
        pad(retailerName, 28),
        pad(formatMoney(Number(row.raw_price)), 10),
        pad(formatMoney(Number(row.effective_price)), 12),
        pad(row.in_stock ? "yes" : "no", 8),
        pad(coupon, 10),
        flags.join(", "),
      ].join(" "),
    );
  }

  console.log("\nBest deal");
  console.log(
    `  ${lowest.retailers?.name ?? "Unknown"} — ${formatMoney(Number(lowest.effective_price))}` +
      ` (raw ${formatMoney(Number(lowest.raw_price))})`,
  );
  console.log(`  ${lowest.product_url}`);
}

main().catch((error) => {
  console.error("Fatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
