/**
 * IndexNow delta/full submit from live sitemap (batch / CLI — not page requests).
 */

import { createAdminClient } from "./supabase-admin";
import {
  getIndexNowKey,
  getIndexNowKeyPath,
  submitIndexNow,
} from "../../src/lib/seo/indexnow";

const DEFAULT_ORIGIN = "https://jp.pbprice.com";

function parseSitemapLocs(xml: string): string[] {
  const locs: string[] = [];
  const re = /<loc>([^<]+)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    locs.push(match[1]!.trim());
  }
  return locs;
}

function diffUrlSets(previous: string[], current: string[]) {
  const prev = new Set(previous);
  const curr = new Set(current);
  const added = current.filter((url) => !prev.has(url));
  const removed = previous.filter((url) => !curr.has(url));
  return { added, removed };
}

async function loadSnapshotUrls(): Promise<string[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("indexnow_snapshot")
    .select("urls")
    .eq("id", 1)
    .maybeSingle();
  if (error) {
    console.warn("[indexnow] snapshot read failed:", error.message);
    return [];
  }
  const raw = data?.urls;
  if (Array.isArray(raw)) return raw.map((url) => String(url));
  return [];
}

async function saveSnapshotUrls(urls: string[]): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("indexnow_snapshot").upsert({
    id: 1,
    urls,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    console.warn("[indexnow] snapshot write failed:", error.message);
    return false;
  }
  return true;
}

async function fetchSitemapUrls(origin: string): Promise<string[]> {
  const sitemapUrl = `${origin.replace(/\/$/, "")}/sitemap.xml`;
  const response = await fetch(sitemapUrl, {
    headers: { "Cache-Control": "no-cache" },
  });
  if (!response.ok) {
    throw new Error(`sitemap fetch failed: ${response.status} ${sitemapUrl}`);
  }
  const xml = await response.text();
  return parseSitemapLocs(xml).slice(0, 10_000);
}

export async function runIndexNowAfterBatch(options?: {
  full?: boolean;
  origin?: string;
}): Promise<void> {
  const key = getIndexNowKey();
  if (!key) {
    console.log("IndexNow skipped — INDEXNOW_KEY not set");
    return;
  }

  const origin =
    options?.origin?.trim() ||
    process.env.JP_SITE_URL?.trim() ||
    process.env.PRODUCTION_URL?.trim() ||
    DEFAULT_ORIGIN;

  const host = new URL(origin).hostname;
  const current = await fetchSitemapUrls(origin);
  const previous = await loadSnapshotUrls();
  const { added, removed } = diffUrlSets(previous, current);

  const full = options?.full === true || previous.length === 0;
  const toSubmit = full ? current : [...new Set([...added, ...removed])];

  if (toSubmit.length === 0) {
    console.log(
      `[indexnow] no changes (current=${current.length}, skip submit)`,
    );
    return;
  }

  const submit = await submitIndexNow({
    host,
    key,
    urls: toSubmit,
    keyPath: getIndexNowKeyPath(),
  });

  console.log(
    `[indexnow] mode=${full ? "full" : "delta"} submit=${toSubmit.length} current=${current.length} added=${added.length} removed=${removed.length} http=${submit.status}${submit.ok ? " ok" : ""}${submit.error ? ` err=${submit.error.slice(0, 160)}` : ""}`,
  );

  if (submit.ok) {
    await saveSnapshotUrls(current);
  }
}