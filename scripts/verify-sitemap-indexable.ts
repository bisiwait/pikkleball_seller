/**
 * Verify sitemap only lists indexable product slugs.
 *
 * npx tsx scripts/verify-sitemap-indexable.ts
 * npx tsx scripts/verify-sitemap-indexable.ts --base https://jp.pbprice.com
 */

import { config } from "dotenv";

config({ path: ".env.local" });

import { createAdminClient } from "./lib/supabase-admin";
import { isIndexablePickleballProductPage } from "@/lib/seo/indexable-product";

const BLOCKED_SLUGS = [
  "11six24-pegasus-power-warranty-paddle",
  "diadem-hero-8mm",
  "diadem-hero-starter-kit-8mm",
  "diadem-icon-8mm",
  "diadem-monopoly-board-4-paddle-starter-kit",
  "diadem-people-of-pickleball-by-shelby-and-sandy",
  "diadem-the-skull-by-shelby-and-sandy-limited-edition-bundle",
  "gearbox-pressure-x-complete-set-2-paddles",
  "gearbox-pressure-x-complete-set-2-paddles-preorder-ships-10-1",
  "gearbox-pressure-x-complete-set-2-paddles-ships-10-7-26",
  "gearbox-pressure-x-elongated-complete-set-2-paddles",
  "gearbox-pressure-x-elongated-complete-set-2-paddles-ships-10-7-26",
  "gearbox-pressure-x-hybrid-complete-set-2-paddles-16mm",
  "gearbox-pressure-x-hybrid-complete-set-2-paddles-preorder-ships-11-16-26",
  "gearbox-pressure-x-hybrid-complete-set-2-paddles-preorder-ships-11-24-26-16mm",
  "joola-agassi-graf-champion-pickleball-pack-12mm",
  "joola-astral-pickleball-pack",
  "joola-ben-johns-blue-lightning-pickleball-pack",
  "joola-dash-pickleball-pack-10mm",
  "joola-essentials-pickleball-pack",
  "joola-perseus-aurora-pickleball-pack",
];

function parseBase(): string {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--base" && args[i + 1]) {
      return args[i + 1].replace(/\/$/, "");
    }
  }
  return (
    process.env.PRODUCTION_URL?.trim() ??
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ??
    "https://jp.pbprice.com"
  );
}

async function runSitemapIndexableVerify() {
  const base = parseBase();
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("gears")
    .select("slug, brand, model, specs")
    .eq("sport_id", "pickleball");
  const indexableSlugs = (data ?? [])
    .filter((row) =>
      isIndexablePickleballProductPage({
        brand: String(row.brand ?? ""),
        model: String(row.model ?? ""),
        slug: String(row.slug ?? ""),
        specs: (row.specs as Record<string, unknown> | null) ?? null,
      }),
    )
    .map((row) => String(row.slug));
  const slugSet = new Set(indexableSlugs);

  const res = await fetch(`${base}/sitemap.xml`);
  const xml = await res.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const productLocs = locs.filter((url) => url.includes("/pickleball/") && !url.includes("/pickleball/"));

  const productUrlPattern = /\/pickleball\/([a-z0-9-]+)$/;
  const productSlugsInXml = locs
    .map((url) => productUrlPattern.exec(url)?.[1])
    .filter((slug): slug is string => Boolean(slug));

  const blockedInDbQuery = BLOCKED_SLUGS.filter((slug) => slugSet.has(slug));
  const blockedInXml = BLOCKED_SLUGS.filter((slug) =>
    productSlugsInXml.includes(slug),
  );

  console.log(
    JSON.stringify(
      {
        base,
        sitemapHttp: res.status,
        totalLocCount: locs.length,
        indexableGearRows: indexableSlugs.length,
        productUrlsInXml: productSlugsInXml.length,
        blockedInFetch: blockedInDbQuery,
        blockedStillInXml: blockedInXml,
      },
      null,
      2,
    ),
  );

  if (blockedInDbQuery.length > 0 || blockedInXml.length > 0) {
    process.exit(1);
  }
}

runSitemapIndexableVerify().catch((err) => {
  console.error(err);
  process.exit(1);
});