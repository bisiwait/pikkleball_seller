import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandListingGrid } from "@/components/catalog/brand-listing-grid";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { GuideHubLinks } from "@/components/guide/guide-hub-links";
import { getBrandEditorial } from "@/lib/seo/jp-brand-editorial";
import { toBrandListingCardDTO } from "@/lib/catalog/brand-listing-card";
import { isSecondaryListing } from "@/lib/catalog/demand-brands";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getJpCatalogListingIndex } from "@/lib/catalog/jp-catalog-listing-index";
import { getMarketPublicUrl } from "@/lib/market/config";
import { isJpAmazonSearchAffiliateConfigured } from "@/lib/market/jp-marketplace-search-config";
import { getSiteMarket } from "@/lib/market/server";
import {
  brandNameMatches,
  findJpBrandPage,
  JP_BRAND_PAGES,
} from "@/lib/seo/jp-brand-pages";

export const revalidate = 300;

interface BrandPageProps {
  params: Promise<{ brand: string }>;
}

export function generateStaticParams() {
  return JP_BRAND_PAGES.map((page) => ({ brand: page.slug }));
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { brand: slug } = await params;
  const page = findJpBrandPage(slug);
  const market = await getSiteMarket();
  if (!page || market !== "jp") return {};

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/brand/${page.slug}`;
  const title = `${page.ja}（${page.brand}）パドルの楽天・Amazon価格`;
  const description = `${page.ja}のピックルボールパドル一覧。楽天市場・Amazon.co.jpで価格があるモデルから購入できます。価格未掲載モデルは各モールで検索できます。`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
    },
  };
}

export default async function JpBrandPage({ params }: BrandPageProps) {
  const { brand: slug } = await params;
  const page = findJpBrandPage(slug);
  const market = await getSiteMarket();
  if (!page || market !== "jp") notFound();

  const index = await getJpCatalogListingIndex();
  const jpShowAmazonSearch = isJpAmazonSearchAffiliateConfigured();

  const brandEntries = index
    .filter((entry) => brandNameMatches(entry.gear.brand, page.brand))
    .sort((a, b) => {
      const aShare = hasShareableJpPrice(a.offer) ? 0 : 1;
      const bShare = hasShareableJpPrice(b.offer) ? 0 : 1;
      if (aShare !== bShare) return aShare - bShare;
      const aSecondary = isSecondaryListing(a.gear.model);
      const bSecondary = isSecondaryListing(b.gear.model);
      if (aSecondary !== bSecondary) return aSecondary ? 1 : -1;
      return a.gear.model.localeCompare(b.gear.model, "en");
    });

  if (brandEntries.length === 0) notFound();

  const listingCards = brandEntries.map(toBrandListingCardDTO);
  const pricedCount = listingCards.filter((card) => card.price != null).length;
  const editorial = getBrandEditorial(page.slug);

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/brand/${page.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${page.ja}（${page.brand}）パドルの価格`,
    url: pageUrl,
    inLanguage: "ja-JP",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: brandEntries.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${entry.gear.brand} ${entry.gear.model}`,
        url: `${origin}/pickleball/${entry.gear.slug}`,
      })),
    },
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
        {" · "}
        <Link href="/pickleball/brand" className="hover:underline">
          ブランド別
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        {page.ja}（{page.brand}）のパドル価格
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        {page.ja}のピックルボールパドル全{brandEntries.length}モデルです。
        {page.models}など、国内ショップに価格があるモデルはカードから購入できます。価格未掲載モデルは楽天市場・Amazonで検索できます。
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        掲載{brandEntries.length}モデル（価格あり {pricedCount}件）。金額と在庫は店舗側で変わります。
      </p>
      <BrandListingGrid
        cards={listingCards}
        jpShowAmazonSearch={jpShowAmazonSearch}
      />
      {editorial ? <GuideEditorialSections content={editorial} /> : null}
      <GuideHubLinks />
    </div>
  );
}