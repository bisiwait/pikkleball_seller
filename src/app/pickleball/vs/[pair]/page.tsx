import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandListingGrid } from "@/components/catalog/brand-listing-grid";
import { VsSpecTable } from "@/components/vs/vs-spec-table";
import { toBrandListingCardDTO } from "@/lib/catalog/brand-listing-card";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { getJpCatalogListingIndex } from "@/lib/catalog/jp-catalog-listing-index";
import { getMarketPublicUrl } from "@/lib/market/config";
import { isJpAmazonSearchAffiliateConfigured } from "@/lib/market/jp-marketplace-search-config";
import { getSiteMarket } from "@/lib/market/server";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { buildJpVsSummary } from "@/lib/seo/jp-vs-summary";
import {
  findJpVsPair,
  getJpVsPairs,
  parseVsPairSlug,
} from "@/lib/seo/jp-vs-pairs";

export const revalidate = 300;

interface VsPageProps {
  params: Promise<{ pair: string }>;
}

export async function generateStaticParams() {
  const pairs = await getJpVsPairs();
  return pairs.map((p) => ({ pair: p.pairSlug }));
}

export async function generateMetadata({
  params,
}: VsPageProps): Promise<Metadata> {
  const { pair } = await params;
  const market = await getSiteMarket();
  if (market !== "jp") return {};

  const parsed = parseVsPairSlug(pair);
  if (!parsed) return {};

  const index = await getJpCatalogListingIndex();
  const left = index.find((e) => e.gear.slug === parsed.slugA);
  const right = index.find((e) => e.gear.slug === parsed.slugB);
  if (!left || !right) return {};

  const nameA = japanFacingName(left.gear.brand, left.gear.model);
  const nameB = japanFacingName(right.gear.brand, right.gear.model);
  const title = `${nameA} vs ${nameB}｜価格・スペック比較`;
  const description = `${nameA}と${nameB}のスペックと国内最安価格をデータに基づいて並べた比較ページです。`;
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/vs/${pair}`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: { title, description, url: pageUrl, type: "website" },
  };
}

export default async function VsComparisonPage({ params }: VsPageProps) {
  const { pair } = await params;
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const vsPair = await findJpVsPair(pair);
  const parsed = parseVsPairSlug(pair);
  if (!vsPair || !parsed) notFound();

  const index = await getJpCatalogListingIndex();
  const left = index.find((e) => e.gear.slug === parsed.slugA);
  const right = index.find((e) => e.gear.slug === parsed.slugB);
  if (!left || !right) notFound();

  const nameA = japanFacingName(left.gear.brand, left.gear.model);
  const nameB = japanFacingName(right.gear.brand, right.gear.model);
  const jpShowAmazonSearch = isJpAmazonSearchAffiliateConfigured();

  const profileL = buildPaddleProfile(
    { brand: left.gear.brand, model: left.gear.model, specs: left.gear.specs },
    "jp",
  );
  const profileR = buildPaddleProfile(
    {
      brand: right.gear.brand,
      model: right.gear.model,
      specs: right.gear.specs,
    },
    "jp",
  );

  const summaryLines = buildJpVsSummary(
    {
      gear: left.gear,
      profile: profileL,
      price: left.effectivePrice,
    },
    {
      gear: right.gear,
      profile: profileR,
      price: right.effectivePrice,
    },
  );

  const cards = [left, right].map((e) => toBrandListingCardDTO(e));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
        {" · "}
        <Link href="/pickleball/guide" className="hover:underline">
          選び方ガイド
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        {nameA} vs {nameB}
      </h1>
      <p className="mt-3 max-w-3xl leading-relaxed text-zinc-600">
        国内ショップに掲載がある価格と、登録されているスペック項目だけを並べています。
      </p>

      <BrandListingGrid cards={cards} jpShowAmazonSearch={jpShowAmazonSearch} />

      {summaryLines.length > 0 ? (
        <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-zinc-900">データ上の違い</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
            {summaryLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <VsSpecTable left={left} right={right} />

      <p className="mt-8 text-sm text-zinc-500">
        <Link href={`/pickleball/${left.gear.slug}`} className="text-emerald-700 hover:underline">
          {nameA}の商品ページ
        </Link>
        {" · "}
        <Link href={`/pickleball/${right.gear.slug}`} className="text-emerald-700 hover:underline">
          {nameB}の商品ページ
        </Link>
      </p>
    </div>
  );
}