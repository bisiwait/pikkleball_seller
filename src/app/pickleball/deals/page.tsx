import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import { SharePanel } from "@/components/shared/share-panel";
import { getDiscountPercent } from "@/lib/catalog/deals";
import { getPickleballCatalogForMarket } from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { hasOpsAccessCookie, OPS_COOKIE_NAME } from "@/lib/ops/auth";
import {
  buildAutoPostContent,
  buildDealsDigestShareContent,
} from "@/lib/share/social-templates";
import { buildDealsItemListJsonLd } from "@/lib/seo/deals-jsonld";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { WeeklySharePicks } from "@/components/catalog/weekly-share-picks";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { getHubEditorial } from "@/lib/seo/jp-hub-editorial";
import {
  pickDealsForMarket,
  pickWeeklySharePicks,
} from "@/lib/share/deal-picks";

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  const isJapan = market === "jp";
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/deals`;
  const title = isJapan
    ? "セール中のパドルを買う"
    : "Deals & Coupons — PBprice";
  const description = isJapan
    ? "楽天市場とAmazon.co.jpで今買えるピックルボールパドル。ヨーラ、セルカーク、シックスゼロなど、購入ボタンから店舗へ進めます。"
    : "Paddles with coupons and discounts. Open the shop to buy at the listed price.";

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      siteName: isJapan ? "PBprice JP" : "PBprice",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function DealsPage() {
  const market = await getSiteMarket();
  const isJapan = market === "jp";
  const gears = await getPickleballCatalogForMarket(market);
  const { picks: deals, mode: dealMode } = pickDealsForMarket(gears, market, 24);
  const weeklySharePicks = isJapan ? pickWeeklySharePicks(gears, market) : [];
  const validCompareSlugs = new Set(gears.map((gear) => gear.slug));
  const shareWeekLabel = isJapan
    ? new Intl.DateTimeFormat("ja-JP", {
        timeZone: "Asia/Tokyo",
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date())
    : "";
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/deals?utm_source=gearcompare&utm_medium=share&utm_campaign=deals`;
  const digestShare = buildDealsDigestShareContent({
    pageUrl,
    market,
    dealCount: deals.length,
    mode: dealMode,
  });
  const isBestPriceMode = isJapan && dealMode === "best_price";
  const canonicalPageUrl = `${origin}/pickleball/deals`;
  const itemListJsonLd = buildDealsItemListJsonLd({
    pageUrl: canonicalPageUrl,
    market,
    deals: deals.map((deal) => ({
      name: isJapan
        ? japanFacingName(deal.gear.brand, deal.gear.model)
        : `${deal.gear.brand} ${deal.gear.model}`,
      url: `${origin}/pickleball/${deal.gear.slug}`,
    })),
  });
  const cookieStore = await cookies();
  const showOpsLink = await hasOpsAccessCookie(
    cookieStore.get(OPS_COOKIE_NAME)?.value,
  );
  const hubEditorial = isJapan ? getHubEditorial("deals") : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <Link
        href="/pickleball"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        {isJapan ? "← カタログに戻る" : "← Back to catalog"}
      </Link>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
            {isJapan ? "今買える" : "Buy now"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            {isJapan
              ? isBestPriceMode
                ? "今すぐ買えるパドル"
                : "セール中のパドル"
              : "Deals & Coupon Paddles"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            {isJapan
              ? "検索されやすいモデルから、楽天・Amazon.co.jp へそのまま進めます。購入前に店舗ページで在庫と送料を確認してください。"
              : "Products with coupons or discounts. Open the shop to buy at the listed price."}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 self-start">
          {showOpsLink ? (
            <Link
              href="/pickleball/deals/ops"
              className="inline-flex rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100"
            >
              {isJapan ? "今日のX投稿" : "Today's X post"}
            </Link>
          ) : null}
          <a
            href="/feed/deals.xml"
            className="inline-flex rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700"
          >
            RSS /feed/deals.xml
          </a>
        </div>
      </div>

      <SharePanel
        content={digestShare}
        siteMarket={market}
        pageType="catalog"
      />
      {isJapan ? (
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-zinc-500">
          無料運用: 下の「今週シェアする3本」から週2〜3回 X / LINE 投稿（有料 API
          不要）。
        </p>
      ) : null}

      {isJapan ? (
        <WeeklySharePicks
          picks={weeklySharePicks}
          validCompareSlugs={validCompareSlugs}
          weekLabel={shareWeekLabel}
        />
      ) : null}

      {deals.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <p className="font-medium text-zinc-900">
            {isJapan
              ? "現在クーポン・割引付きの商品がありません"
              : "No coupon or discount deals right now"}
          </p>
          <Link
            href="/pickleball"
            className="mt-4 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            {isJapan ? "カタログを見る" : "Browse catalog"}
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-8">
          {deals.map((deal) => {
            const shareContent = buildAutoPostContent({
              brand: deal.gear.brand,
              model: deal.gear.model,
              effectivePrice: deal.offer.effectivePrice,
              currency: deal.offer.currency,
              couponCode: deal.offer.couponCode,
              discountPercent: deal.discountPercent,
              pageUrl: deal.pageUrl.replace("utm_medium=auto", "utm_medium=share"),
              market,
              displayName: isJapan
                ? japanFacingName(deal.gear.brand, deal.gear.model)
                : undefined,
              retailerName: deal.offer.retailerName,
            });
            const discount = getDiscountPercent(deal.offer);

            return (
              <article
                id={`deal-${deal.gear.slug}`}
                key={deal.gear.id}
                className="scroll-mt-24 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5"
              >
                <div className="grid min-w-0 gap-6 lg:grid-cols-[240px_1fr]">
                  <Link
                    href={`/pickleball/${deal.gear.slug}`}
                    className="block rounded-xl border border-zinc-200 p-3 transition-colors hover:border-emerald-300"
                  >
                    <GearImage
                      imageUrl={deal.gear.image_url}
                      alt={
                        isJapan
                          ? japanFacingName(deal.gear.brand, deal.gear.model)
                          : `${deal.gear.brand} ${deal.gear.model}`
                      }
                      brand={deal.gear.brand}
                      className="aspect-[4/3] rounded-lg"
                    />
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      {deal.gear.brand}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-zinc-900">
                      {isJapan
                        ? japanFacingName(deal.gear.brand, deal.gear.model)
                        : deal.gear.model}
                    </p>
                  </Link>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {discount != null && discount > 0 ? (
                        <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">
                          {discount}% OFF
                        </span>
                      ) : isBestPriceMode ? (
                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                          購入可
                        </span>
                      ) : null}
                      {deal.offer.couponCode ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                          {deal.offer.couponCode}
                        </span>
                      ) : null}
                      <span className="text-sm text-zinc-500">
                        {deal.offer.retailerName} ·{" "}
                        {formatPrice(deal.offer.effectivePrice, deal.offer.currency)}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
                      <AffiliateLink
                        priceId={deal.offer.priceId}
                        gearSlug={deal.gear.slug}
                        retailerName={deal.offer.retailerName}
                        pageType="catalog"
                        label={
                          isJapan
                            ? `${deal.offer.retailerName}で購入`
                            : "Buy best price"
                        }
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 sm:w-auto"
                      >
                        {isJapan
                          ? `${deal.offer.retailerName}で購入`
                          : "Buy best price"}
                        <ExternalLink className="h-4 w-4" />
                      </AffiliateLink>
                      <Link
                        href={`/pickleball/${deal.gear.slug}`}
                        className="inline-flex w-full items-center justify-center rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700 sm:w-auto"
                      >
                        {isJapan ? "詳細・価格比較" : "Details & compare"}
                      </Link>
                    </div>

                    <details className="mt-4">
                      <summary className="cursor-pointer text-xs font-medium text-zinc-500">
                        {isJapan ? "シェア用の文章" : "Share text"}
                      </summary>
                      <div className="mt-3">
                        <SharePanel
                          content={shareContent}
                          siteMarket={market}
                          pageType="product"
                          variant="compact"
                        />
                      </div>
                      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600">
                        {shareContent.body}
                      </pre>
                    </details>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {hubEditorial ? <GuideEditorialSections content={hubEditorial} /> : null}
    </div>
  );
}
