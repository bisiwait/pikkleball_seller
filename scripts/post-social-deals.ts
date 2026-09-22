/**
 * Post the next deal to X (or preview with --dry-run).
 *
 * Usage:
 *   npm run post:social -- --market jp
 *   npm run post:social -- --market intl --dry-run
 */

import { config } from "dotenv";

config({ path: ".env.local" });

import { createAdminClient } from "./lib/supabase-admin";
import { pickNextAutoPostCandidate } from "../src/lib/share/deal-picks";
import {
  getPostedSlugs,
  logSocialPost,
} from "../src/lib/share/social-post-log";
import {
  buildAutoPostContent,
  trimForX,
} from "../src/lib/share/social-templates";
import { isXPostingConfigured, postToX } from "../src/lib/share/x-poster";
import { isPickleballPaddleGear } from "../src/lib/catalog/paddle-listing";
import {
  inferRetailerMarket,
  isJpAffiliateRetailer,
} from "../src/lib/market/retailers";
import type { SiteMarket } from "../src/lib/market/types";
import type { GearWithPrices, Retailer } from "../src/types/gear";

const GEAR_SELECT = `
  id,
  sport_id,
  brand,
  model,
  slug,
  image_url,
  specs,
  gear_prices (
    id,
    gear_id,
    retailer_id,
    raw_price,
    effective_price,
    currency,
    in_stock,
    product_url,
    last_checked_at,
    retailers (
      id,
      name,
      market,
      base_url,
      affiliate_param_template,
      coupon_code,
      discount_rate,
      shipping_policy
    )
  )
`;

function parseMarket(value: string | undefined): SiteMarket {
  return value === "jp" ? "jp" : "intl";
}

function normalizeRetailer(
  retailer: Retailer | Retailer[] | null | undefined,
): Retailer | null {
  if (!retailer) return null;
  const row = Array.isArray(retailer) ? (retailer[0] ?? null) : retailer;
  if (!row) return null;
  return {
    ...row,
    market: inferRetailerMarket(row.name, row.market),
  };
}

function normalizeGear(row: Record<string, unknown>): GearWithPrices {
  const prices = (row.gear_prices as Record<string, unknown>[] | null) ?? [];
  return {
    id: String(row.id),
    sport_id: String(row.sport_id),
    brand: String(row.brand),
    model: String(row.model),
    slug: String(row.slug),
    image_url: (row.image_url as string | null) ?? null,
    specs: (row.specs as GearWithPrices["specs"]) ?? {},
    gear_prices: prices
      .map((priceRow) => {
        const retailer = normalizeRetailer(
          priceRow.retailers as Retailer | Retailer[] | null,
        );
        if (!retailer) return null;
        return {
          id: String(priceRow.id),
          gear_id: String(priceRow.gear_id),
          retailer_id: String(priceRow.retailer_id),
          raw_price: Number(priceRow.raw_price),
          effective_price: Number(priceRow.effective_price),
          currency: String(priceRow.currency),
          in_stock: Boolean(priceRow.in_stock),
          product_url: String(priceRow.product_url),
          last_checked_at: String(priceRow.last_checked_at),
          retailers: retailer,
        };
      })
      .filter((price): price is GearWithPrices["gear_prices"][number] => price != null),
  };
}

function filterForMarket(gears: GearWithPrices[], market: SiteMarket) {
  return gears
    .map((gear) => ({
      ...gear,
      gear_prices: gear.gear_prices.filter((price) => {
        if (price.retailers.market !== market) return false;
        if (market === "jp" && !isJpAffiliateRetailer(price.retailers.name)) {
          return false;
        }
        return true;
      }),
    }))
    .filter((gear) => market !== "jp" || gear.gear_prices.length > 0);
}

async function fetchCatalog(market: SiteMarket): Promise<GearWithPrices[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("gears")
    .select(GEAR_SELECT)
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (error) throw new Error(error.message);

  return filterForMarket(
    (data ?? []).map((row) => normalizeGear(row as Record<string, unknown>)),
    market,
  ).filter((gear) => isPickleballPaddleGear(gear));
}

function parseArgs(): { market: SiteMarket; dryRun: boolean } {
  const args = process.argv.slice(2);
  let market: SiteMarket = "jp";
  let dryRun = false;

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--market" && args[i + 1]) {
      market = parseMarket(args[i + 1]);
      i += 1;
    } else if (args[i] === "--dry-run") {
      dryRun = true;
    }
  }

  return { market, dryRun };
}

async function main() {
  const { market, dryRun } = parseArgs();
  console.log(`=== Social auto-post (${market}${dryRun ? ", dry-run" : ""}) ===\n`);

  const gears = await fetchCatalog(market);
  const postedSlugs = await getPostedSlugs(market, "x");
  const candidate = pickNextAutoPostCandidate(gears, market, postedSlugs);

  if (!candidate) {
    console.log(JSON.stringify({ ok: true, posted: false, reason: "no_candidate" }, null, 2));
    return;
  }

  const content = buildAutoPostContent({
    brand: candidate.gear.brand,
    model: candidate.gear.model,
    effectivePrice: candidate.offer.effectivePrice,
    currency: candidate.offer.currency,
    couponCode: candidate.offer.couponCode,
    discountPercent: candidate.discountPercent,
    pageUrl: candidate.pageUrl,
    market,
  });

  const postText = trimForX(content.body);

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          dryRun: true,
          gearSlug: candidate.gear.slug,
          postText,
          postUrl: candidate.pageUrl,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (!isXPostingConfigured()) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          posted: false,
          reason: "x_not_configured",
          gearSlug: candidate.gear.slug,
          postText,
        },
        null,
        2,
      ),
    );
    console.log("\nSet X_API_* env vars to enable live posting.");
    return;
  }

  const tweet = await postToX(postText);
  await logSocialPost({
    gearSlug: candidate.gear.slug,
    market,
    platform: "x",
    postText,
    postUrl: candidate.pageUrl,
    externalPostId: tweet.id,
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        posted: true,
        tweetId: tweet.id,
        gearSlug: candidate.gear.slug,
        postText,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
