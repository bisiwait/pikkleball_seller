#!/usr/bin/env node
/**
 * Notify search engines about jp.pbprice.com sitemap (+ optional IndexNow).
 *
 * Usage:
 *   npm run ping:discovery
 *   PRODUCTION_URL=https://jp.pbprice.com npm run ping:discovery
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { submitIndexNow, getIndexNowKey } from "../src/lib/seo/indexnow";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function pingSitemap(sitemapUrl: string, label: string): Promise<void> {
  const endpoints = [
    `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
    `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
  ];

  for (const url of endpoints) {
    try {
      const response = await fetch(url, { method: "GET" });
      const ok = response.ok || response.status === 200;
      console.log(
        `  ${ok ? "✓" : "✗"} ${label} ${url.split("?")[0]} → ${response.status}`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "failed";
      console.log(`  ✗ ${label} ${url.split("?")[0]} → ${message}`);
    }
  }
}

function parseSitemapLocs(xml: string): string[] {
  const locs: string[] = [];
  const re = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    locs.push(match[1]!.trim());
  }
  return locs;
}

async function main() {
  const origin = (
    process.env.PRODUCTION_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://jp.pbprice.com"
  )
    .trim()
    .replace(/\/$/, "");

  const sitemapUrl = `${origin}/sitemap.xml`;
  const host = new URL(origin).hostname;

  console.log("Discovery ping");
  console.log("==============");
  console.log(`Origin:   ${origin}`);
  console.log(`Sitemap:  ${sitemapUrl}\n`);

  console.log("Sitemap ping (Google / Bing)");
  await pingSitemap(sitemapUrl, host);

  const key = getIndexNowKey();
  if (key) {
    console.log("\nIndexNow (from sitemap.xml)");
    try {
      const response = await fetch(sitemapUrl);
      const xml = await response.text();
      const urls = parseSitemapLocs(xml).slice(0, 10_000);
      const submit = await submitIndexNow({ host, key, urls });
      console.log(
        `  ${submit.ok ? "✓" : "✗"} ${submit.urlCount} URLs → status ${submit.status}${submit.error ? ` (${submit.error})` : ""}`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "failed";
      console.log(`  ✗ sitemap fetch: ${message}`);
    }
  } else {
    console.log("\nIndexNow skipped — set INDEXNOW_KEY in Vercel / .env.local");
  }

  console.log(
    "\nNext: Google Search Console → property jp.pbprice.com → submit sitemap (see docs/JP_DISCOVERY.md)",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
