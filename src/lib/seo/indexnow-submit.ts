import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import {
  buildJpSitemapAbsoluteUrls,
  diffUrlSets,
} from "@/lib/seo/jp-sitemap-urls";
import {
  getIndexNowKey,
  getIndexNowKeyPath,
  submitIndexNow,
  type IndexNowSubmitResult,
} from "@/lib/seo/indexnow";

export interface IndexNowRunLog {
  mode: "full" | "delta";
  currentCount: number;
  submittedCount: number;
  added: number;
  removed: number;
  submit: IndexNowSubmitResult;
  snapshotUpdated: boolean;
}

async function loadSnapshotUrls(): Promise<string[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("indexnow_snapshot")
    .select("urls")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    console.error("[indexnow] snapshot read failed:", error.message);
    return [];
  }

  return (data?.urls as string[] | null) ?? [];
}

async function saveSnapshotUrls(urls: string[]): Promise<boolean> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("indexnow_snapshot").upsert({
    id: 1,
    urls,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("[indexnow] snapshot write failed:", error.message);
    return false;
  }
  return true;
}

export async function runIndexNowFromSitemap(options?: {
  /** Submit entire current sitemap regardless of snapshot (initial 548 URLs). */
  full?: boolean;
  /** Extra URLs to include (e.g. after price sync). */
  extraUrls?: string[];
}): Promise<IndexNowRunLog | null> {
  const key = getIndexNowKey();
  if (!key) {
    console.log("[indexnow] skipped — INDEXNOW_KEY not set");
    return null;
  }

  const host = new URL(
    process.env.JP_SITE_URL?.trim() || "https://jp.pbprice.com",
  ).hostname;

  const current = await buildJpSitemapAbsoluteUrls();
  const extra = (options?.extraUrls ?? []).filter(Boolean);
  const currentSet = new Set([...current, ...extra]);
  const currentList = [...currentSet].sort();

  const previous = await loadSnapshotUrls();
  const { added, removed } = diffUrlSets(previous, currentList);

  const full = options?.full === true || previous.length === 0;
  const toSubmit = full
    ? currentList
    : [...new Set([...added, ...removed, ...extra])];

  if (toSubmit.length === 0) {
    console.log("[indexnow] no URL changes — skip submit");
    return {
      mode: "delta",
      currentCount: currentList.length,
      submittedCount: 0,
      added: added.length,
      removed: removed.length,
      submit: { ok: true, status: 0, urlCount: 0 },
      snapshotUpdated: false,
    };
  }

  const submit = await submitIndexNow({
    host,
    key,
    urls: toSubmit,
    keyPath: getIndexNowKeyPath(),
  });

  console.log(
    `[indexnow] mode=${full ? "full" : "delta"} submitted=${toSubmit.length} current=${currentList.length} http=${submit.status}${submit.ok ? " ok" : ""}${submit.error ? ` error=${submit.error.slice(0, 120)}` : ""}`,
  );

  const snapshotUpdated =
    submit.ok && (await saveSnapshotUrls(currentList));

  return {
    mode: full ? "full" : "delta",
    currentCount: currentList.length,
    submittedCount: toSubmit.length,
    added: added.length,
    removed: removed.length,
    submit,
    snapshotUpdated,
  };
}