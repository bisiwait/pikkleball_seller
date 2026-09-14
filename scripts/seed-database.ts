#!/usr/bin/env node
/**
 * Seed Supabase with initial pickleball catalog data.
 * Usage: npm run db:seed
 */

import { config as loadEnv } from "dotenv";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function runSqlFile(supabase: ReturnType<typeof createAdminClient>, filename: string) {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase", "migrations", filename),
    "utf8",
  );

  const { error } = await supabase.rpc("exec_sql", { query: sql });
  if (error) {
    throw new Error(`${filename}: ${error.message}`);
  }
}

async function seedViaInserts(supabase: ReturnType<typeof createAdminClient>) {
  const { error: sportError } = await supabase
    .from("sports")
    .upsert({ id: "pickleball", name: "Pickleball" });
  if (sportError) throw new Error(`sports: ${sportError.message}`);

  const retailers = [
    {
      id: "11111111-1111-4111-8111-111111111101",
      name: "Six Zero",
      base_url: "https://sixzero.com",
      affiliate_param_template: "?ref=gearcompare",
      coupon_code: null,
      discount_rate: null,
    },
    {
      id: "11111111-1111-4111-8111-111111111102",
      name: "Vatic Pro",
      base_url: "https://vaticpro.com",
      affiliate_param_template: "?utm_source=gearcompare&utm_medium=affiliate",
      coupon_code: null,
      discount_rate: null,
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      name: "Pickleball Central",
      base_url: "https://www.pickleballcentral.com",
      affiliate_param_template: "?utm_campaign=gearcompare",
      coupon_code: "SAVE10",
      discount_rate: 0.1,
    },
  ];

  const { error: retailerError } = await supabase
    .from("retailers")
    .upsert(retailers);
  if (retailerError) throw new Error(`retailers: ${retailerError.message}`);

  const gears = [
    {
      id: "22222222-2222-4222-8222-222222222201",
      sport_id: "pickleball",
      brand: "Six Zero",
      model: "Double Black Diamond 16mm",
      slug: "six-zero-double-black-diamond-16mm",
      image_url: null,
      specs: {
        thickness_mm: 16,
        shape: "hybrid",
        weight_avg_oz: 8.1,
        raw_carbon: true,
        surface: "toray_t700",
        core: "polymer_honeycomb",
      },
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      sport_id: "pickleball",
      brand: "Vatic Pro",
      model: "Prism Flash 16mm",
      slug: "vatic-pro-prism-flash-16mm",
      image_url: null,
      specs: {
        thickness_mm: 16,
        shape: "widebody",
        weight_avg_oz: 8.0,
        raw_carbon: true,
        surface: "raw_carbon",
        core: "polymer_honeycomb",
      },
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      sport_id: "pickleball",
      brand: "Six Zero",
      model: "Ruby 16mm",
      slug: "six-zero-ruby-16mm",
      image_url: null,
      specs: {
        thickness_mm: 16,
        shape: "elongated",
        weight_avg_oz: 8.0,
        raw_carbon: false,
        surface: "fiberglass",
        core: "polymer_honeycomb",
      },
    },
  ];

  const { error: gearError } = await supabase.from("gears").upsert(gears);
  if (gearError) throw new Error(`gears: ${gearError.message}`);

  const prices = [
    {
      gear_id: "22222222-2222-4222-8222-222222222201",
      retailer_id: "11111111-1111-4111-8111-111111111101",
      raw_price: 199.0,
      effective_price: 199.0,
      currency: "USD",
      in_stock: true,
      product_url: "https://sixzero.com/products/double-black-diamond-16mm",
    },
    {
      gear_id: "22222222-2222-4222-8222-222222222201",
      retailer_id: "11111111-1111-4111-8111-111111111103",
      raw_price: 199.0,
      effective_price: 179.1,
      currency: "USD",
      in_stock: true,
      product_url: "https://www.pickleballcentral.com/SixZeroDoubleBlackDiamond16mm/",
    },
    {
      gear_id: "22222222-2222-4222-8222-222222222202",
      retailer_id: "11111111-1111-4111-8111-111111111102",
      raw_price: 139.99,
      effective_price: 139.99,
      currency: "USD",
      in_stock: true,
      product_url: "https://vaticpro.com/products/prism-flash-16mm",
    },
    {
      gear_id: "22222222-2222-4222-8222-222222222202",
      retailer_id: "11111111-1111-4111-8111-111111111103",
      raw_price: 149.99,
      effective_price: 134.99,
      currency: "USD",
      in_stock: true,
      product_url: "https://www.pickleballcentral.com/VaticProPrismFlash16mm/",
    },
    {
      gear_id: "22222222-2222-4222-8222-222222222203",
      retailer_id: "11111111-1111-4111-8111-111111111101",
      raw_price: 149.0,
      effective_price: 149.0,
      currency: "USD",
      in_stock: true,
      product_url: "https://sixzero.com/products/ruby-16mm",
    },
    {
      gear_id: "22222222-2222-4222-8222-222222222203",
      retailer_id: "11111111-1111-4111-8111-111111111103",
      raw_price: 159.0,
      effective_price: 143.1,
      currency: "USD",
      in_stock: false,
      product_url: "https://www.pickleballcentral.com/SixZeroRuby16mm/",
    },
  ];

  const { error: priceError } = await supabase
    .from("gear_prices")
    .upsert(prices, { onConflict: "gear_id,retailer_id" });
  if (priceError) throw new Error(`gear_prices: ${priceError.message}`);
}

async function main() {
  console.log("Seeding Supabase database...");
  const supabase = createAdminClient();

  const { count: gearCount, error: countError } = await supabase
    .from("gears")
    .select("*", { count: "exact", head: true });

  if (countError) {
    if (countError.message.includes("does not exist") || countError.code === "42P01") {
      console.error(
        "\nTables not found. Run these SQL files in Supabase SQL Editor first:\n" +
          "  1. supabase/migrations/20260914000001_initial_schema.sql\n" +
          "  2. supabase/migrations/20260914000003_public_read_rls.sql\n",
      );
      process.exit(1);
    }
    throw new Error(countError.message);
  }

  if ((gearCount ?? 0) > 0) {
    console.log(`Already seeded (${gearCount} gears). Skipping.`);
    return;
  }

  await seedViaInserts(supabase);

  const { count: finalCount } = await supabase
    .from("gears")
    .select("*", { count: "exact", head: true });

  console.log(`Done. ${finalCount} gears inserted.`);
}

main().catch((error) => {
  console.error("\nSeed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
