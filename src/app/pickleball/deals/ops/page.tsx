import type { Metadata } from "next";
import Link from "next/link";
import { DealsOpsConsole } from "@/components/ops/deals-ops-console";
import { TodayXPost } from "@/components/ops/today-x-post";
import { SeoAutomationStatus } from "@/components/ops/seo-automation-status";
import { getPickleballCatalogForMarket } from "@/lib/data/gears";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { prepareManualSocialPost } from "@/lib/share/auto-post";
import { pickDealsForMarket } from "@/lib/share/deal-picks";
import { buildAutoPostContent } from "@/lib/share/social-templates";

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  const isJapan = market === "jp";

  return {
    title: isJapan ? "運用コンソール — PBprice" : "Ops console — PBprice",
    description: isJapan
      ? "X 投稿チェックリストとテンプレート（非公開）"
      : "X posting checklist and templates (private)",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function DealsOpsPage() {
  const market = await getSiteMarket();
  const isJapan = market === "jp";
  const gears = await getPickleballCatalogForMarket(market);
  const { picks: deals, mode: dealMode } = pickDealsForMarket(gears, market, 24);
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const dealsUrl = `${origin}/pickleball/deals?utm_source=pbprice&utm_medium=share&utm_campaign=deals`;
  const compareUrl = `${origin}/pickleball/compare?utm_source=pbprice&utm_medium=share&utm_campaign=compare`;

  const todayPost = await prepareManualSocialPost(market);
  const todayImageUrl = todayPost
    ? (gears.find((gear) => gear.slug === todayPost.gearSlug)?.image_url ?? null)
    : null;

  const suggestedDeals = deals.slice(0, 3).map((deal) => ({
    brand: deal.gear.brand,
    model: deal.gear.model,
    slug: deal.gear.slug,
    discountPercent: deal.discountPercent,
    shareContent: buildAutoPostContent({
      brand: deal.gear.brand,
      model: deal.gear.model,
      effectivePrice: deal.offer.effectivePrice,
      currency: deal.offer.currency,
      couponCode: deal.offer.couponCode,
      discountPercent: deal.discountPercent,
      pageUrl: deal.pageUrl.replace("utm_medium=auto", "utm_medium=share"),
      market,
    }),
  }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/pickleball/deals"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        {isJapan ? "← deals ページに戻る" : "← Back to deals"}
      </Link>

      {isJapan ? (
        <div className="mt-6">
          <SeoAutomationStatus />
        </div>
      ) : null}

      <div className="mt-6">
        {todayPost ? (
          <TodayXPost
            gearSlug={todayPost.gearSlug}
            postText={todayPost.postText}
            imageUrl={todayImageUrl}
            isJapan={isJapan}
          />
        ) : (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-sm text-zinc-600">
            {isJapan
              ? "今日投稿できる価格のあるパドルがありません。"
              : "No priced paddle is ready to post today."}
          </p>
        )}
      </div>

      <div className="mt-6">
        <DealsOpsConsole
          market={market}
          dealsUrl={dealsUrl}
          compareUrl={compareUrl}
          dealCount={deals.length}
          suggestedDeals={suggestedDeals}
          xAccountUrl="https://x.com/pbprice10"
        />
      </div>

      {dealMode === "best_price" && isJapan ? (
        <p className="mt-6 text-xs text-zinc-500">
          現在 deals は「国内最安値」モードです。クーポンが少ない週は最安値ネタで投稿してください。
        </p>
      ) : null}
    </div>
  );
}
