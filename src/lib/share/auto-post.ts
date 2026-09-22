import { pickNextAutoPostCandidate } from "@/lib/share/deal-picks";
import {
  clearOldestPostsIfNeeded,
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
