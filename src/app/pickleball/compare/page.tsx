import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { CompareSharePanel } from "@/components/detail/compare-share-panel";
import { ComparePageToolbar } from "@/components/compare/compare-page-toolbar";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { getGearsBySlugs } from "@/lib/data/gears";
import { formatPrice, formatShape, formatShapeJa } from "@/lib/format";
import { getMarketPublicUrl, getSiteMarket } from "@/lib/market";
import type { SiteMarket } from "@/lib/market/types";
import { getDestinationCountry } from "@/lib/shipping/server";
import {
  buildAbsoluteUrl,
  buildCompareOgImagePath,
  buildCompareShareContent,
  parseCompareSlugs,
} from "@/lib/share/gear-share";

interface ComparePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const COMPARE_ROWS_JP = [
  { key: "playStyle", label: "プレースタイル" },
  { key: "generation", label: "世代" },
  { key: "thickness", label: "コア厚" },
  { key: "shape", label: "形状" },
  { key: "surface", label: "フェイス素材" },
  { key: "core", label: "コア素材" },
  { key: "price", label: "最安価格" },
] as const;

const COMPARE_ROWS_INTL = [
  { key: "playStyle", label: "Play Style" },
  { key: "generation", label: "Generation" },
  { key: "thickness", label: "Core Thickness" },
  { key: "shape", label: "Shape" },
  { key: "surface", label: "Face Material" },
  { key: "core", label: "Core Material" },
  { key: "price", label: "Best Price" },
] as const;

const COPY = {
  jp: {
    back: "← カタログに戻る",
    title: "パドル比較",
    subtitle: "最大3本まで並べて、プレースタイル・世代・素材・価格を比較できます。",
    emptyTitle: "パドル比較",
    emptyBody:
      "カタログや商品ページの「比較に追加」から最大3本まで選べます。2本以上で比較表を表示します。",
    browse: "カタログを見る",
    rowHeader: "項目",
    detailSuffix: "の詳細",
  },
  intl: {
    back: "← Back to catalog",
    title: "Paddle Comparison",
    subtitle: "Compare up to 3 paddles by play style, generation, materials, and price.",
    emptyTitle: "Paddle Comparison",
    emptyBody:
      "Use Add to compare on catalog or product pages (up to 3 paddles). Compare table appears with 2 or more.",
    browse: "Browse catalog",
    rowHeader: "Spec",
    detailSuffix: " details",
  },
} as const;

function getCompareRows(market: SiteMarket) {
  return market === "jp" ? COMPARE_ROWS_JP : COMPARE_ROWS_INTL;
}

export async function generateMetadata({
  searchParams,
}: ComparePageProps): Promise<Metadata> {
  const params = await searchParams;
  const market = await getSiteMarket();
  const slugs = parseCompareSlugs(params.slugs);

  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const canonical = `${origin}/pickleball/compare${
    slugs.length >= 2 ? `?slugs=${slugs.join(",")}` : ""
  }`;

  if (slugs.length < 2) {
    const description =
      market === "jp"
        ? "カタログや商品ページから最大3本まで選び、スペック・素材・国内最安価格を横並びで比較できます。"
        : "Pick up to 3 paddles from the catalog and compare specs, materials, and best prices.";
    return {
      title: market === "jp" ? "パドルを比較して安い方を買う" : "Paddle Comparison",
      description,
      alternates: { canonical: `${origin}/pickleball/compare` },
      openGraph: {
        title: market === "jp" ? "パドル比較" : "Paddle Comparison",
        description,
        url: `${origin}/pickleball/compare`,
        type: "website",
      },
    };
  }

  const gears = await getGearsBySlugs(slugs);

  if (gears.length < 2) {
    return { title: "Not Found — GearCompare" };
  }

  const names = gears.map((gear) => `${gear.brand} ${gear.model}`).join(" vs ");
  const description =
    market === "jp"
      ? `${names} のスペック・素材・最安価格を並べて比較。`
      : `Compare ${names} by specs, materials, and best prices.`;
  const ogImage = buildCompareOgImagePath(slugs);

  return {
    title: market === "jp" ? `${names}の価格比較` : `${names} — PBprice`,
    description,
    alternates: { canonical },
    openGraph: {
      title: names,
      description,
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: names,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: names,
      description,
      images: [ogImage],
    },
  };
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = await searchParams;
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const slugs = parseCompareSlugs(params.slugs);
  const copy = COPY[market];
  const compareRows = getCompareRows(market);

  if (slugs.length < 2) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <Link
          href="/pickleball"
          className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
        >
          {copy.back}
        </Link>
        <div className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <h1 className="text-2xl font-semibold text-zinc-900">{copy.emptyTitle}</h1>
          <p className="mt-3 text-sm text-zinc-600">{copy.emptyBody}</p>
          <Link
            href="/pickleball"
            className="mt-6 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            {copy.browse}
          </Link>
        </div>
      </div>
    );
  }

  const gears = await getGearsBySlugs(slugs);

  if (gears.length < 2) {
    notFound();
  }

  const profiles = gears.map((gear) => ({
    gear,
    profile: buildPaddleProfile(
      {
        brand: gear.brand,
        model: gear.model,
        specs: gear.specs,
      },
      market,
    ),
    offer: getMarketLowestOffer(gear, destination, market),
  }));

  const requestHeaders = await headers();
  const pageUrl = buildAbsoluteUrl(
    `/pickleball/compare?slugs=${slugs.join(",")}`,
    requestHeaders.get("host"),
  );
  const shareContent = buildCompareShareContent({
    gears: gears.map((gear) => ({ brand: gear.brand, model: gear.model })),
    pageUrl,
    market,
  });

  function cellValue(
    key: (typeof compareRows)[number]["key"],
    index: number,
  ): string {
    const { gear, profile, offer } = profiles[index];
    const formatShapeLabel =
      market === "jp" ? formatShapeJa : formatShape;

    switch (key) {
      case "playStyle":
        return profile.playStyleLabel ?? "—";
      case "generation":
        return profile.generation ?? "—";
      case "thickness":
        return profile.thicknessLabel ?? "—";
      case "shape":
        return (
          profile.shapeLabel ??
          formatShapeLabel(String(gear.specs.shape ?? "—"))
        );
      case "surface":
        return profile.surfaceLabel ?? "—";
      case "core":
        return profile.coreLabel ?? "—";
      case "price":
        return offer
          ? formatPrice(offer.effectivePrice, offer.currency)
          : "—";
      default:
        return "—";
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/pickleball"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        {copy.back}
      </Link>

      <div className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">{copy.subtitle}</p>
      </div>

      <ComparePageToolbar
        paddles={profiles.map(({ gear }) => ({
          slug: gear.slug,
          brand: gear.brand,
          model: gear.model,
        }))}
        siteMarket={market}
      />

      <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200">
          <thead>
            <tr className="bg-zinc-50">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {copy.rowHeader}
              </th>
              {profiles.map(({ gear }) => (
                <th
                  key={gear.id}
                  className="min-w-[220px] px-4 py-3 text-left align-top"
                >
                  <div className="flex flex-col gap-3">
                    <GearImage
                      imageUrl={gear.image_url}
                      alt={`${gear.brand} ${gear.model}`}
                      brand={gear.brand}
                      className="aspect-[4/3] rounded-lg"
                    />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        {gear.brand}
                      </p>
                      <Link
                        href={`/pickleball/${gear.slug}`}
                        className="mt-1 block text-sm font-semibold text-zinc-900 hover:text-emerald-700"
                      >
                        {gear.model}
                      </Link>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {compareRows.map((row) => (
              <tr key={row.key}>
                <th className="px-4 py-3 text-left text-sm font-medium text-zinc-500">
                  {row.label}
                </th>
                {profiles.map(({ gear }, index) => (
                  <td
                    key={`${gear.id}-${row.key}`}
                    className="px-4 py-3 text-sm font-medium text-zinc-900"
                  >
                    {cellValue(row.key, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map(({ gear, offer }) =>
          offer ? (
            <AffiliateLink
              key={`buy-${gear.id}`}
              priceId={offer.priceId}
              gearSlug={gear.slug}
              retailerName={offer.retailerName}
              pageType="compare"
              label={
                market === "jp"
                  ? `${offer.retailerName}で購入`
                  : "Buy best price"
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              {market === "jp"
                ? `${offer.retailerName}で購入`
                : `Buy ${gear.model}`}
              <ExternalLink className="h-4 w-4" />
            </AffiliateLink>
          ) : (
            <Link
              key={`detail-${gear.id}`}
              href={`/pickleball/${gear.slug}`}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700"
            >
              {market === "jp" ? `${gear.model} の詳細` : `${gear.model} details`}
            </Link>
          ),
        )}
      </div>

      <CompareSharePanel content={shareContent} siteMarket={market} />

      <div className="mt-6 flex flex-wrap gap-3">
        {profiles.map(({ gear }) => (
          <Link
            key={gear.id}
            href={`/pickleball/${gear.slug}`}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            {market === "jp" ? `${gear.model} の詳細` : `${gear.model}${copy.detailSuffix}`}
          </Link>
        ))}
      </div>
    </div>
  );
}
