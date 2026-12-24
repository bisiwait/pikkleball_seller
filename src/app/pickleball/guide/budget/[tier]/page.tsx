import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandListingGrid } from "@/components/catalog/brand-listing-grid";
import { GuideBudgetLinks } from "@/components/guide/guide-budget-links";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { getGuideEditorial } from "@/lib/seo/jp-guide-editorial";
import { toBrandListingCardDTO } from "@/lib/catalog/brand-listing-card";
import { getMarketPublicUrl } from "@/lib/market/config";
import { isJpAmazonSearchAffiliateConfigured } from "@/lib/market/jp-marketplace-search-config";
import { getSiteMarket } from "@/lib/market/server";
import {
  findJpBudgetGuide,
  getBudgetIndexEntries,
  JP_BUDGET_GUIDE_SLUGS,
  type JpBudgetGuideSlug,
} from "@/lib/seo/jp-budget-guides";

export const revalidate = 300;

interface BudgetPageProps {
  params: Promise<{ tier: string }>;
}

export function generateStaticParams() {
  return JP_BUDGET_GUIDE_SLUGS.map((tier) => ({ tier }));
}

export async function generateMetadata({
  params,
}: BudgetPageProps): Promise<Metadata> {
  const { tier } = await params;
  const guide = findJpBudgetGuide(tier);
  const market = await getSiteMarket();
  if (!guide || market !== "jp") return {};

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/guide/budget/${guide.slug}`;

  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: pageUrl,
      type: "website",
    },
  };
}

export default async function BudgetGuidePage({ params }: BudgetPageProps) {
  const { tier } = await params;
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const guide = findJpBudgetGuide(tier);
  if (!guide) notFound();

  const entries = await getBudgetIndexEntries(tier as JpBudgetGuideSlug);
  const jpShowAmazonSearch = isJpAmazonSearchAffiliateConfigured();
  const cards = entries.map((e) => toBrandListingCardDTO(e));
  const editorial = getGuideEditorial(guide.slug);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball/guide" className="hover:underline">
          選び方ガイド
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        {guide.h1}
      </h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-zinc-600">{guide.lead}</p>
      <p className="mt-2 text-sm text-zinc-500">
        掲載{cards.length}モデル（最安値の安い順。価格更新で並びは変わります）。
      </p>

      {cards.length === 0 ? (
        <p className="mt-8 text-sm text-zinc-600">
          この価格帯で国内掲載があるモデルはまだありません。
        </p>
      ) : (
        <BrandListingGrid cards={cards} jpShowAmazonSearch={jpShowAmazonSearch} />
      )}

      {editorial ? <GuideEditorialSections content={editorial} /> : null}

      <GuideBudgetLinks />
    </div>
  );
}