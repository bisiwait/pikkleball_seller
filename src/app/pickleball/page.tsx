import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BuyNowCarousel } from "@/components/catalog/buy-now-carousel";
import { CatalogDiscoverySection } from "@/components/catalog/catalog-discovery-section";
import { CatalogMobileHero } from "@/components/catalog/catalog-mobile-hero";
import { CatalogSharePanel } from "@/components/catalog/catalog-share-panel";
import { PickleballCatalogClient } from "@/components/catalog/pickleball-catalog-client";
import { TodayBuys } from "@/components/catalog/today-buys";
import { JpComparePresets } from "@/components/catalog/jp-compare-presets";
import {
  JP_COMPARE_PRESETS,
  type JpComparePreset,
} from "@/lib/seo/jp-compare-presets";
import { DestinationSelector } from "@/components/shared/destination-selector";
import { getMarketPublicUrl } from "@/lib/market/config";
import {
  CATALOG_INITIAL_VISIBLE,
  catalogHasActiveFilters,
  isCatalogViewAll,
} from "@/lib/catalog/catalog-display";
import { resolveCatalogView } from "@/lib/catalog/catalog-index";
import {
  getAvailableBrands,
  getBrandsWithInventory,
  parseCatalogFilters,
} from "@/lib/catalog/filters";
import { parseCatalogSort } from "@/lib/catalog/sort";
import { getPickleballCatalog } from "@/lib/data/gears";
import { pickDealsForMarket } from "@/lib/share/deal-picks";
import { getSiteMarket } from "@/lib/market";
import { getDestinationCountry } from "@/lib/shipping/server";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { getHubEditorial } from "@/lib/seo/jp-hub-editorial";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { siteOgImageMetadata } from "@/lib/seo/default-share-images";
import { TAP_LINK } from "@/lib/ui/touch-classes";

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  const isJapan = market === "jp";
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball`;

  const title = isJapan
    ? "ピックルボールパドル価格比較 — Amazon・楽天"
    : "Pickleball Paddles — PBprice";
  const description = isJapan
    ? "楽天市場・Amazon.co.jpのピックルボールパドル価格。ヨーラ、セルカーク、シックスゼロ、ダイアデムなど、日本で検索されるブランドの購入先を比較できます。"
    : "Search and compare pickleball paddle prices across retailers. Filter by brand, core thickness, shape, and price.";

  const shareImages = siteOgImageMetadata(market);

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      images: shareImages.openGraphImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: shareImages.twitterImages,
    },
  };
}

interface PickleballCatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PickleballCatalogPage({
  searchParams,
}: PickleballCatalogPageProps) {
  const params = await searchParams;
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const isJapanSite = market === "jp";
  const filters = parseCatalogFilters(params);
  const sort = parseCatalogSort(params.sort);
  const allGears = await getPickleballCatalog();
  const catalogView = resolveCatalogView(
    allGears,
    destination,
    market,
    filters,
    sort,
  );
  const availableBrands = getAvailableBrands(allGears);
  const brandsWithInventory = [...getBrandsWithInventory(allGears)];
  const todayBuys = isJapanSite
    ? pickDealsForMarket(allGears, market, 6).picks
    : [];
  const slugSet = new Set(allGears.map((gear) => gear.slug));
  const comparePresets: JpComparePreset[] = isJapanSite
    ? JP_COMPARE_PRESETS.filter((preset) =>
        preset.slugs.every((item) => slugSet.has(item)),
      )
    : [];

  const viewAll = isCatalogViewAll(params);
  const visibleCards = viewAll
    ? catalogView.cards
    : catalogView.cards.slice(0, CATALOG_INITIAL_VISIBLE);
  const hiddenCardCount = Math.max(
    0,
    catalogView.cards.length - visibleCards.length,
  );
  const showListCta =
    isJapanSite && !catalogHasActiveFilters(params) && catalogView.totalCount > 0;
  const hubEditorial = isJapanSite ? getHubEditorial("catalog") : null;
  const heroCard = catalogView.cards.find(
    (card) =>
      card.imageUrl &&
      card.offer != null &&
      hasShareableJpPrice(card.offer),
  );
  const heroTitle = heroCard
    ? japanFacingName(heroCard.brand, heroCard.model)
    : "ピックルボールパドル";
  const heroProduct =
    heroCard?.imageUrl && heroCard.offer && hasShareableJpPrice(heroCard.offer)
      ? {
          slug: heroCard.slug,
          title: heroTitle,
          imageUrl: heroCard.imageUrl,
          brand: heroCard.brand,
          offer: heroCard.offer,
        }
      : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 lg:py-8">
      {isJapanSite ? (
        <Suspense fallback={null}>
          <CatalogMobileHero heroProduct={heroProduct} />
        </Suspense>
      ) : null}

      <div className="mb-8 hidden lg:block">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-teal-700">
              {isJapanSite ? "ピックルボール" : "Pickleball"}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
              {isJapanSite ? "ピックルボールパドルの最安値" : "Paddle Price Comparison"}
            </h1>
            <p className="mt-2 text-zinc-600">
              {isJapanSite
                ? "楽天市場とAmazon.co.jpの価格です。ヨーラ、セルカーク、シックスゼロ、ダイアデムから、今買えるモデルを選べます。"
                : "Pick a shipping country to compare estimated totals (item + shipping). Duties and FX not included."}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                href="/pickleball/diagnosis"
                className={`${TAP_LINK} text-sm font-medium text-teal-700 hover:bg-teal-50 hover:text-teal-800 active:bg-teal-100`}
              >
                パドル診断 →
              </Link>
              <Link
                href="/pickleball/deals"
                className={`${TAP_LINK} text-sm font-medium text-teal-700 hover:bg-teal-50 hover:text-teal-800 active:bg-teal-100`}
              >
                {isJapanSite
                  ? "セール中のパドルを買う →"
                  : "Deals & coupons →"}
              </Link>
            </div>
          </div>
          {!isJapanSite ? (
            <DestinationSelector
              value={destination}
              siteMarket={market}
              className="sm:hidden"
            />
          ) : null}
        </div>
      </div>

      {isJapanSite ? (
        <BuyNowCarousel cards={catalogView.cards} />
      ) : null}

      {isJapanSite ? (
        <div className="hidden lg:block">
          <TodayBuys picks={todayBuys} />
        </div>
      ) : null}

      <Suspense
        fallback={
          <div className="rounded-xl border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
            {isJapanSite ? "カタログを読み込み中…" : "Loading catalog…"}
          </div>
        }
      >
        <PickleballCatalogClient
          cards={visibleCards}
          resultCount={catalogView.resultCount}
          totalCount={catalogView.totalCount}
          hiddenCardCount={hiddenCardCount}
          viewAll={viewAll}
          showListCta={showListCta}
          profileInventory={{
            playStyles: [...catalogView.profileInventory.playStyles],
            generations: [...catalogView.profileInventory.generations],
            surfaces: [...catalogView.profileInventory.surfaces],
            cores: [...catalogView.profileInventory.cores],
          }}
          availableBrands={availableBrands}
          brandsWithInventory={brandsWithInventory}
          siteMarket={market}
          initialFilters={filters}
          initialSort={sort}
        />
      </Suspense>

      {isJapanSite ? (
        <div className="mt-10 hidden lg:block">
          <JpComparePresets presets={comparePresets} />
        </div>
      ) : null}

      {isJapanSite ? (
        <div className="mt-10">
          <CatalogDiscoverySection />
        </div>
      ) : null}

      {isJapanSite ? (
        <CatalogSharePanel
          filters={filters}
          resultCount={catalogView.resultCount}
          siteMarket={market}
        />
      ) : null}

      {hubEditorial ? <GuideEditorialSections content={hubEditorial} /> : null}
    </div>
  );
}
