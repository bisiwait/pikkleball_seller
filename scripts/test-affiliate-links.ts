#!/usr/bin/env node
/**
 * Verify affiliate URL resolution.
 *
 * Usage:
 *   npm run test:affiliate
 *   AFFILIATE_PICKLEBALL_CENTRAL=abc123 npm run test:affiliate
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  buildAffiliateProductUrl,
  resolveAffiliateTemplate,
  RETAILER_AFFILIATE_ENV,
} from "../src/lib/affiliate";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SAMPLE_URL = "https://pickleballcentral.com/example-paddle/";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    console.error(`FAIL: ${message}`);
    process.exit(1);
  }
}

console.log("Affiliate link resolution");
console.log("=========================\n");

console.log("Env var mapping:");
for (const [retailer, envKey] of Object.entries(RETAILER_AFFILIATE_ENV)) {
  const configured = Boolean(process.env[envKey]?.trim());
  console.log(`  ${retailer.padEnd(24)} ${envKey.padEnd(32)} ${configured ? "set" : "(empty)"}`);
}

console.log("\nStatic template (no AFF_ID):");
const vatic = resolveAffiliateTemplate(
  "Vatic Pro",
  "?utm_source=gearcompare&utm_medium=affiliate",
);
assert(
  vatic === "?utm_source=gearcompare&utm_medium=affiliate",
  "UTM-only template should pass through",
);
console.log("  Vatic Pro UTM → unchanged");

console.log("\nAFF_ID placeholder:");
const prevCentral = process.env.AFFILIATE_PICKLEBALL_CENTRAL;
process.env.AFFILIATE_PICKLEBALL_CENTRAL = "test-affiliate-123";

const central = resolveAffiliateTemplate(
  "Pickleball Central",
  "?af_id=AFF_ID",
);
assert(central === "?af_id=test-affiliate-123", "AFF_ID should be replaced");
console.log("  Pickleball Central → ?af_id=test-affiliate-123");

const centralUrl = buildAffiliateProductUrl(
  SAMPLE_URL,
  "Pickleball Central",
  "?af_id=AFF_ID",
);
assert(
  centralUrl === `${SAMPLE_URL}?af_id=test-affiliate-123`,
  "Product URL should include affiliate param",
);
console.log(`  URL → ${centralUrl}`);

delete process.env.AFFILIATE_PICKLEBALL_CENTRAL;
if (prevCentral) process.env.AFFILIATE_PICKLEBALL_CENTRAL = prevCentral;

const missingId = resolveAffiliateTemplate("Pickleball Central", "?af_id=AFF_ID");
assert(missingId === null, "Missing env should skip affiliate params");
console.log("  Missing env → null (raw product URL)");

const rawUrl = buildAffiliateProductUrl(
  SAMPLE_URL,
  "Pickleball Central",
  "?af_id=AFF_ID",
);
assert(rawUrl === SAMPLE_URL, "Missing env should not modify URL");
console.log(`  URL → ${rawUrl}`);

console.log("\nRelative product URLs (mall scrape):");
const relative = "/SixZeroDoubleBlackDiamond16mm/";
const resolved = buildAffiliateProductUrl(
  relative,
  "Pickleball Central",
  "?af_id=AFF_ID",
  "https://www.pickleballcentral.com",
);
assert(
  resolved.startsWith("https://www.pickleballcentral.com/SixZeroDoubleBlackDiamond16mm"),
  "Relative paths should resolve against retailer base_url",
);
console.log(`  ${relative} → ${resolved}`);

const honoluluLegacy = buildAffiliateProductUrl(
  "https://honolulupickleballcompany.com/products/sword-shield-j2k",
  "Honolulu Pickleball Company",
  null,
  "https://808pickle.com",
);
assert(
  honoluluLegacy.startsWith("https://808pickle.com/products/sword-shield-j2k"),
  "Honolulu legacy domain should rewrite to 808pickle.com",
);
console.log(`  honolulupickleballcompany.com → ${honoluluLegacy}`);

console.log("\nJapan affiliate deep links:");
const rakutenSample = "https://item.rakuten.co.jp/example/paddle/";
const prevRakuten = process.env.AFFILIATE_RAKUTEN_ID;
process.env.AFFILIATE_RAKUTEN_ID = "test-rakuten-id";
const rakutenUrl = buildAffiliateProductUrl(rakutenSample, "楽天市場", null);
assert(
  rakutenUrl.startsWith("https://hb.afl.rakuten.co.jp/hgc/test-rakuten-id/?pc="),
  "Rakuten should use affiliate deep link",
);
console.log(`  Rakuten → ${rakutenUrl}`);

const yahooSample = "https://store.shopping.yahoo.co.jp/example/paddle.html";
const prevSid = process.env.VALUECOMMERCE_SID;
const prevPid = process.env.VALUECOMMERCE_YAHOO_PID;
process.env.VALUECOMMERCE_SID = "test-vc-sid";
process.env.VALUECOMMERCE_YAHOO_PID = "1234567";
const yahooUrl = buildAffiliateProductUrl(yahooSample, "Yahoo!ショッピング", null);
assert(
  yahooUrl.startsWith("https://ck.jp.ap.valuecommerce.com/sclick?"),
  "Yahoo should use ValueCommerce wrapper",
);
assert(yahooUrl.includes("sid=test-vc-sid"), "Yahoo wrapper should include sid");
console.log(`  Yahoo → ${yahooUrl}`);

delete process.env.AFFILIATE_RAKUTEN_ID;
if (prevRakuten) process.env.AFFILIATE_RAKUTEN_ID = prevRakuten;
delete process.env.VALUECOMMERCE_SID;
delete process.env.VALUECOMMERCE_YAHOO_PID;
if (prevSid) process.env.VALUECOMMERCE_SID = prevSid;
if (prevPid) process.env.VALUECOMMERCE_YAHOO_PID = prevPid;

console.log("\nAll checks passed.");
