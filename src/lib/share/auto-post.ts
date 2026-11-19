import { pickNextAutoPostCandidate } from "@/lib/share/deal-picks";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import {
  clearOldestPostsIfNeeded,
  getLatestSocialPostSince,
  getPostedSlugs,
  logSocialPost,
} from "@/lib/share/social-post-log";
import {
  buildAutoPostContent,
  trimForX,
} from "@/lib/share/social-templates";
import { isXPostingConfigured, postToX } from "@/lib/share/x-poster";
import { getPickleballCatalogForMarket } from "@/lib/data/gears";
import { parseSiteMarket } from "@/lib/market/config";
import type { SiteMarket } from "@/lib/market/types";

export interface AutoPostResult {
  ok: boolean;
  dryRun: boolean;
  market: SiteMarket;
  posted: boolean;
  gearSlug?: string;
  postText?: string;
  postUrl?: string;
  tweetId?: string;
  reason?: string;
}

export interface ManualSocialPost {
  gearSlug: string;
  postText: string;
  postUrl: string;
  headline: string;
}

export function startOfTodayJstIso(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return new Date(`${year}-${month}-${day}T00:00:00+09:00`).toISOString();
}

/** Today's prepared post. Reuses the same copy until the next Japan date. */
export async function prepareManualSocialPost(
  market: SiteMarket,
): Promise<ManualSocialPost | null> {
  const postedToday = await getLatestSocialPostSince(
    market,
    "x",
    startOfTodayJstIso(),
  );
  if (postedToday) {
    const headline = postedToday.postText.split("\n")[0] ?? postedToday.postText;
    return {
      gearSlug: postedToday.gearSlug,
      postText: postedToday.postText,
      postUrl: postedToday.postUrl,
      headline,
    };
  }

  const gears = await getPickleballCatalogForMarket(market);
  const postedSlugs = await getPostedSlugs(market, "x");
  const candidate = pickNextAutoPostCandidate(gears, market, postedSlugs);
  if (!candidate) return null;

  const displayName =
    market === "jp"
      ? japanFacingName(candidate.gear.brand, candidate.gear.model)
      : undefined;
  const content = buildAutoPostContent({
    brand: candidate.gear.brand,
    model: candidate.gear.model,
    effectivePrice: candidate.offer.effectivePrice,
    currency: candidate.offer.currency,
    couponCode: candidate.offer.couponCode,
    discountPercent: candidate.discountPercent,
    pageUrl: candidate.pageUrl,
    market,
    displayName,
    retailerName: candidate.offer.retailerName,
  });

  return {
    gearSlug: candidate.gear.slug,
    postText: trimForX(content.body),
    postUrl: candidate.pageUrl,
    headline: content.headline,
  };
}

export async function recordManualSocialPost(
  market: SiteMarket,
  gearSlug: string,
): Promise<boolean> {
  const prepared = await prepareManualSocialPost(market);
  if (!prepared || prepared.gearSlug !== gearSlug) return false;

  await logSocialPost({
    gearSlug: prepared.gearSlug,
    market,
    platform: "x",
    postText: prepared.postText,
    postUrl: prepared.postUrl,
    externalPostId: null,
  });
  await clearOldestPostsIfNeeded(market, "x");
  return true;
}

export async function runAutoSocialPost(options: {
  market: SiteMarket;
  dryRun?: boolean;
}): Promise<AutoPostResult> {
  const market = options.market;
  const dryRun = options.dryRun === true;
  const gears = await getPickleballCatalogForMarket(market);
  const postedSlugs = await getPostedSlugs(market, "x");
  const candidate = pickNextAutoPostCandidate(gears, market, postedSlugs);

  if (!candidate) {
    return {
      ok: true,
      dryRun,
      market,
      posted: false,
      reason: "no_candidate",
    };
  }

  const displayName =
    market === "jp"
      ? japanFacingName(candidate.gear.brand, candidate.gear.model)
      : undefined;
  const content = buildAutoPostContent({
    brand: candidate.gear.brand,
    model: candidate.gear.model,
    effectivePrice: candidate.offer.effectivePrice,
    currency: candidate.offer.currency,
    couponCode: candidate.offer.couponCode,
    discountPercent: candidate.discountPercent,
    pageUrl: candidate.pageUrl,
    market,
    displayName,
    retailerName: candidate.offer.retailerName,
  });

  const postText = trimForX(content.body);

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      market,
      posted: false,
      gearSlug: candidate.gear.slug,
      postText,
      postUrl: candidate.pageUrl,
      reason: "dry_run",
    };
  }

  if (!isXPostingConfigured()) {
    return {
      ok: true,
      dryRun: false,
      market,
      posted: false,
      gearSlug: candidate.gear.slug,
      postText,
      postUrl: candidate.pageUrl,
      reason: "x_not_configured",
    };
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

  await clearOldestPostsIfNeeded(market, "x");

  return {
    ok: true,
    dryRun: false,
    market,
    posted: true,
    gearSlug: candidate.gear.slug,
    postText,
    postUrl: candidate.pageUrl,
    tweetId: tweet.id,
  };
}

export function parseAutoPostMarket(
  value: string | null | undefined,
): SiteMarket {
  return parseSiteMarket(value);
}
