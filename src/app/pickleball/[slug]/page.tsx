import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { MobileBuyBar } from "@/components/detail/mobile-buy-bar";
import { PaddleFeatureSection } from "@/components/detail/paddle-feature-section";
import { ProductRelatedLinks } from "@/components/detail/product-related-links";
import { PriceComparisonTable } from "@/components/detail/price-comparison-table";
import { SimilarPaddles } from "@/components/detail/similar-paddles";
import { SpecTable } from "@/components/detail/spec-table";
import { DestinationSelector } from "@/components/shared/destination-selector";
import { PriceFreshnessNote } from "@/components/shared/price-freshness-note";
import { SharePanel } from "@/components/shared/share-panel";
import { CompareToggleButton } from "@/components/compare/compare-toggle-button";
import {
  filterMonetizedPrices,
  getMarketLowestOffer,
} from "@/lib/catalog/market-offer";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { findSimilarPaddleSlugMatches, type SimilarPaddleMatch } from "@/lib/catalog/paddle-similarity";
import { fetchProductRelatedLinks } from "@/lib/catalog/related-paddles-server";
import { withTimeout } from "@/lib/async/with-timeout";
import {
  getGearBySlug,
  getGearsBySlugs,
  getPickleballSimilarityIndex,
  getPickleballSlugs,
} from "@/lib/data/gears";
import { formatPrice, formatPriceRange, formatShippingEstimate } from "@/lib/format";
import { getMarketPublicUrl, getSiteMarket } from "@/lib/market";
import { getDestinationCountry } from "@/lib/shipping/server";
import { buildDealPageUrl } from "@/lib/share/deal-picks";
import { buildGearShareContent, buildPageUrl } from "@/lib/share/gear-share";
import { findJpBrandPageByName } from "@/lib/seo/jp-brand-pages";
import { japaneseSearchName } from "@/lib/seo/jp-search-name";
import { gearHasShareableJpPrice } from "@/lib/catalog/jp-shareable-price";
import { gearHasStaleShareableJpPrice } from "@/lib/catalog/jp-price-freshness";
import { JpStalePriceSearchHint } from "@/components/detail/jp-stale-price-search-hint";
import { isJpAmazonSearchAffiliateConfigured } from "@/lib/market/jp-marketplace-search-config";
import { buildProductJsonLd } from "@/lib/seo/product-jsonld";

interface PaddleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;

export async function generateStaticParams() {
  const slugs = await getPickleballSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PaddleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = await getDestinationCountry();
  const market = await getSiteMarket();
  const gear = await getGearBySlug(slug);

  if (!gear) {
    return { title: "Not Found — GearCompare" };
  }

  const bestOffer = getMarketLowestOffer(gear, destination, market);
  const hasShareableJp =
    market === "jp" && gearHasShareableJpPrice(gear, market);
  const profile = buildPaddleProfile(
    {
      brand: gear.brand,
      model: gear.model,
      specs: gear.specs,
    },
    market,
  );
  const priceText =
    hasShareableJp && bestOffer
      ? bestOffer.usesLandedPrice &&
        bestOffer.landedMin != null &&
        bestOffer.landedMax != null
        ? formatPriceRange(
            bestOffer.landedMin,
            bestOffer.landedMax,
            bestOffer.currency,
          )
        : formatPrice(bestOffer.effectivePrice, bestOffer.currency)
      : null;

  const productName = `${gear.brand} ${gear.model}`;
  const jpName =
    market === "jp" ? japaneseSearchName(gear.brand, gear.model) : null;
  const jpHeadingName = jpName ?? productName;
  const jpPageTitle = hasShareableJp
    ? `${jpHeadingName}の最安値`
    : `${jpHeadingName}の価格・スペック`;

  const styleSnippet =
    market === "jp"
      ? `${profile.playStyleLabel ?? "パドル"}${profile.generation ? ` / ${profile.generation}` : ""}`
      : `${profile.playStyleLabel ?? "paddle"}${profile.generation ? ` / ${profile.generation}` : ""}`;

  const description =
    market === "jp"
      ? hasShareableJp && priceText
        ? `${jpHeadingName}（${productName}）— ${styleSnippet}。楽天・Amazonの最安 ${priceText}。`
        : `${jpHeadingName}（${productName}）— ${styleSnippet}。日本での価格情報とスペック、購入方法をまとめています。`
      : priceText
        ? `${gear.brand} ${gear.model} — ${styleSnippet}. Best est. ${priceText}. Compare retailer prices.`
        : profile.description ||
          `Compare prices for ${gear.brand} ${gear.model} across retailers.`;

  const ogImages = gear.image_url
    ? [{ url: gear.image_url, alt: productName }]
    : undefined;

  const origin = getMarketPublicUrl(market).replace(/\/$/, "");

  const robots =
    market === "jp"
      ? hasShareableJp
        ? { index: true as const, follow: true as const }
        : { index: false as const, follow: true as const }
      : { index: true as const, follow: true as const };

  return {
    title: market === "jp" ? jpPageTitle : `${productName} — PBprice`,
    description,
    robots,
    alternates: { canonical: `${origin}/pickleball/${slug}` },
    openGraph: {
      title: market === "jp" ? jpPageTitle : productName,
      description,
      url: `${origin}/pickleball/${slug}`,
      type: "website",
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: market === "jp" ? jpPageTitle : productName,
      description,
      images: gear.image_url ? [gear.image_url] : undefined,
    },
  };
}

export default async function PaddleDetailPage({ params }: PaddleDetailPageProps) {
  const { slug } = await params;
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const isJapanSite = market === "jp";
  const [gear, similarityIndex] = await Promise.all([
    withTimeout("getGearBySlug", getGearBySlug(slug), 5000, null),
    withTimeout(
      "similarityIndex",
      getPickleballSimilarityIndex(),
      5000,
      [],
    ),
  ]);

  if (!gear) {
    notFound();
  }

  const slugMatches = findSimilarPaddleSlugMatches(
    gear,
    similarityIndex,
    4,
    market,
  );
  const similarGears = await withTimeout(
    "similarGears",
    getGearsBySlugs(slugMatches.map((match) => match.slug)),
    5000,
    [],
  );
  const similarMatches: SimilarPaddleMatch[] = slugMatches
    .map((match) => {
      const similarGear = similarGears.find((item) => item.slug === match.slug);
      if (!similarGear) return null;
      return {
        gear: similarGear,
        score: match.score,
        reasons: match.reasons,
      };
    })
    .filter((match): match is SimilarPaddleMatch => match != null);

  const jpName = isJapanSite
    ? japaneseSearchName(gear.brand, gear.model)
    : null;
  const brandPage = isJapanSite ? findJpBrandPageByName(gear.brand) : undefined;
  const playStyle = isJapanSite
    ? buildPaddleProfile(
        { brand: gear.brand, model: gear.model, specs: gear.specs },
        "jp",
      ).playStyle
    : null;
  const thicknessRaw = gear.specs?.thickness_mm;
  const thicknessMm =
    typeof thicknessRaw === "number"
      ? thicknessRaw
      : typeof thicknessRaw === "string"
        ? Number(thicknessRaw)
        : null;
  const show16mmGuide =
    isJapanSite &&
    thicknessMm != null &&
    thicknessMm >= 15.5 &&
    thicknessMm < 16.5;
  const styleGuideHref =
    playStyle === "power"
      ? "/pickleball/guide/power"
      : playStyle === "control"
        ? "/pickleball/guide/control"
        : "/pickleball/guide/osusume";
  const styleGuideLabel =
    playStyle === "power"
      ? "パワー系の一覧"
      : playStyle === "control"
        ? "コントロール系の一覧"
        : "おすすめ一覧";
  const bestOffer = getMarketLowestOffer(gear, destination, market);
  const comparisonPrices = filterMonetizedPrices(gear.gear_prices, market);
  const jpMarketplaceSearchFallback =
    isJapanSite && !gearHasShareableJpPrice(gear, market);
  const jpShowAmazonSearchButton =
    jpMarketplaceSearchFallback && isJpAmazonSearchAffiliateConfigured();
  const jpStalePriceSearchHint =
    isJapanSite && gearHasStaleShareableJpPrice(gear, market);
  const jpStaleShowAmazonSearch =
    jpStalePriceSearchHint && isJpAmazonSearchAffiliateConfigured();
  const requestHeaders = await headers();
  const pageUrl = buildPageUrl(slug, requestHeaders.get("host"));
  const sharePageUrl = isJapanSite
    ? buildDealPageUrl(slug, market)
    : pageUrl;
  const { sameBrand: sameBrandLinks, similarPrice: similarPriceLinks } =
    await fetchProductRelatedLinks(
      gear,
      destination,
      market,
      bestOffer?.effectivePrice,
    );

  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const offerRedirectUrl =
    bestOffer != null
      ? `${origin}/api/redirect/${bestOffer.priceId}`
      : null;

  const shareContent =
    bestOffer != null
      ? buildGearShareContent({
          brand: gear.brand,
          model: gear.model,
          effectivePrice: bestOffer.effectivePrice,
          currency: bestOffer.currency,
          couponCode: bestOffer.couponCode,
          pageUrl: sharePageUrl,
          market,
        })
      : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 pb-24 lg:pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildProductJsonLd({
              brand: gear.brand,
              model: gear.model,
              name: jpName ?? undefined,
              slug: gear.slug,
              imageUrl: gear.image_url,
              pageUrl,
              offer: bestOffer,
              offerRedirectUrl,
            }),
          ),
        }}
      />
      <Link
        href="/pickleball"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        {isJapanSite ? "← カタログに戻る" : "← Back to catalog"}
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <GearImage
          imageUrl={gear.image_url}
          alt={`${gear.brand} ${gear.model}`}
          brand={gear.brand}
          className="aspect-square rounded-2xl border border-zinc-200"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
        />

        <div>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
                {gear.brand}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
                {jpName ?? gear.model}
              </h1>
              {jpName ? (
                <p className="mt-2 text-sm text-zinc-600">{gear.model}</p>
              ) : null}
              {isJapanSite ? (
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {brandPage ? (
                    <Link
                      href={`/pickleball/brand/${brandPage.slug}`}
                      className="font-medium text-emerald-700 hover:underline"
                    >
                      {brandPage.ja}の価格一覧
                    </Link>
                  ) : null}
                  <Link
                    href={styleGuideHref}
                    className="font-medium text-emerald-700 hover:underline"
                  >
                    {styleGuideLabel}
                  </Link>
                  {show16mmGuide ? (
                    <Link
                      href="/pickleball/guide/16mm"
                      className="font-medium text-emerald-700 hover:underline"
                    >
                      16mmパドル一覧
                    </Link>
                  ) : null}
                </p>
              ) : null}
            </div>
            {!isJapanSite ? (
              <DestinationSelector
                value={destination}
                siteMarket={market}
                className="sm:hidden"
              />
            ) : null}
          </div>

          <div className="mt-4">
            <SpecTags
              brand={gear.brand}
              model={gear.model}
              specs={gear.specs}
              siteMarket={market}
            />
          </div>

          {bestOffer && (
            <div className="mt-6 rounded-xl bg-emerald-600 p-5 text-white">
              {bestOffer.usesLandedPrice &&
              bestOffer.landedMin != null &&
              bestOffer.landedMax != null ? (
                <>
                  <p className="text-sm font-medium text-emerald-100">
                    {isJapanSite
                      ? "概算最安（商品＋送料目安）"
                      : "Estimated best (item + shipping)"}
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {formatPriceRange(
                      bestOffer.landedMin,
                      bestOffer.landedMax,
                      bestOffer.currency,
                    )}
                  </p>
                  <p className="mt-1 text-sm text-emerald-100">
                    {isJapanSite ? "商品" : "Item"}{" "}
                    {formatPrice(bestOffer.effectivePrice, bestOffer.currency)}
                    {bestOffer.shippingMin != null &&
                    bestOffer.shippingMax != null
                      ? isJapanSite
                        ? ` · 送料目安 ${formatShippingEstimate(bestOffer.shippingMin, bestOffer.shippingMax, bestOffer.currency, "jp")}`
                        : ` · est. shipping ${formatShippingEstimate(bestOffer.shippingMin, bestOffer.shippingMax, bestOffer.currency, "intl")}`
                      : ""}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-emerald-100">
                    {isJapanSite
                      ? "商品価格の最安（送料別）"
                      : "Lowest item price (excl. shipping)"}
                  </p>
                  <p className="mt-1 text-3xl font-bold">
                    {formatPrice(bestOffer.effectivePrice, bestOffer.currency)}
                  </p>
                </>
              )}
              <p className="mt-1 text-sm text-emerald-100">
                {bestOffer.retailerName}
                {bestOffer.couponCode
                  ? isJapanSite
                    ? ` · クーポン ${bestOffer.couponCode}`
                    : ` · coupon ${bestOffer.couponCode}`
                  : ""}
              </p>
              <p className="mt-2 text-xs text-emerald-100/90">
                {isJapanSite
                  ? "表示価格・送料は各国内ショップの目安です。購入前に店舗で最新情報を確認してください。"
                  : "Estimates only. Duties, FX, and checkout shipping may differ. Confirm on the retailer before buying."}
              </p>
              <PriceFreshnessNote
                checkedAt={bestOffer.priceCheckedAt}
                siteMarket={market}
                className="mt-1 text-emerald-100/90"
              />
              <AffiliateLink
                priceId={bestOffer.priceId}
                gearSlug={gear.slug}
                retailerName={bestOffer.retailerName}
                pageType="product"
                label={
                  isJapanSite
                    ? `${bestOffer.retailerName}で購入`
                    : "Shop now"
                }
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                {isJapanSite
                  ? `${bestOffer.retailerName}で購入`
                  : "Shop now"}
                <ExternalLink className="h-4 w-4" />
              </AffiliateLink>
            </div>
          )}

          <CompareToggleButton
            slug={gear.slug}
            brand={gear.brand}
            model={gear.model}
            siteMarket={market}
            variant="detail"
            className="mt-4"
          />
        </div>
      </div>

      <div className="mt-10">
        <PaddleFeatureSection
          brand={gear.brand}
          model={gear.model}
          specs={gear.specs}
          siteMarket={market}
        />
      </div>

      <div className="mt-10">
        <SpecTable
          brand={gear.brand}
          model={gear.model}
          specs={gear.specs}
          siteMarket={market}
        />
      </div>

      <div className="mt-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">
              {isJapanSite ? "価格比較" : "Price Comparison"}
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              {isJapanSite
                ? "国内ショップの商品代・概算送料・概算総額を比較"
                : "Compare item price, estimated shipping, and estimated total by retailer."}
            </p>
          </div>
        </div>
        <PriceComparisonTable
          prices={comparisonPrices}
          bestPriceId={bestOffer?.priceId}
          destination={destination}
          siteMarket={market}
          gearSlug={gear.slug}
          jpMarketplaceSearchFallback={jpMarketplaceSearchFallback}
          jpShowAmazonSearchButton={jpShowAmazonSearchButton}
        />
        {jpStalePriceSearchHint ? (
          <JpStalePriceSearchHint
            gearSlug={gear.slug}
            showAmazon={jpStaleShowAmazonSearch}
          />
        ) : null}
      </div>

      <ProductRelatedLinks
        brandName={gear.brand}
        sameBrand={sameBrandLinks}
        similarPrice={similarPriceLinks}
        siteMarket={market}
      />

      <SimilarPaddles
        currentGear={gear}
        matches={similarMatches}
        destination={destination}
        siteMarket={market}
      />

      {shareContent ? (
        <div className="mt-10 border-t border-zinc-200 pt-8">
          <SharePanel content={shareContent} siteMarket={market} pageType="product" />
        </div>
      ) : null}

      {bestOffer ? (
        <MobileBuyBar
          offer={bestOffer}
          gearSlug={gear.slug}
          isJapanSite={isJapanSite}
        />
      ) : null}
    </div>
  );
}
