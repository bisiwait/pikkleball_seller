import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import {
  buildCompareUrl,
  type SimilarPaddleMatch,
} from "@/lib/catalog/paddle-similarity";
import { formatPrice } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearWithPrices } from "@/types/gear";

interface SimilarPaddlesProps {
  currentGear: GearWithPrices;
  matches: SimilarPaddleMatch[];
  destination: DestinationCountry;
  siteMarket?: SiteMarket;
}

const COPY = {
  jp: {
    title: "類似パドル",
    subtitle: "プレースタイル・コア厚・形状・素材が近いモデル",
    compareTop3: "上位3本を比較",
    details: "詳細",
    compare: "比較",
  },
  intl: {
    title: "Similar Paddles",
    subtitle: "Models with similar play style, core thickness, shape, and materials",
    compareTop3: "Compare top 3",
    details: "Details",
    compare: "Compare",
  },
} as const;

export function SimilarPaddles({
  currentGear,
  matches,
  destination,
  siteMarket = "intl",
}: SimilarPaddlesProps) {
  if (matches.length === 0) return null;

  const copy = COPY[siteMarket];
  const ordered = [...matches].sort((a, b) => {
    const aOffer = getMarketLowestOffer(a.gear, destination, siteMarket);
    const bOffer = getMarketLowestOffer(b.gear, destination, siteMarket);
    const aBuy = aOffer && aOffer.effectivePrice > 1 ? 1 : 0;
    const bBuy = bOffer && bOffer.effectivePrice > 1 ? 1 : 0;
    if (aBuy !== bBuy) return bBuy - aBuy;
    return b.score - a.score;
  });

  return (
    <section className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">{copy.title}</h2>
          <p className="mt-1 text-sm text-zinc-500">{copy.subtitle}</p>
        </div>
        {matches.length >= 2 ? (
          <Link
            href={buildCompareUrl([
              currentGear.slug,
              ...matches.slice(0, 2).map((match) => match.gear.slug),
            ])}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700"
          >
            {copy.compareTop3}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ordered.map((match) => {
          const offer = getMarketLowestOffer(match.gear, destination, siteMarket ?? "jp");
          const title =
            siteMarket === "jp"
              ? japanFacingName(match.gear.brand, match.gear.model)
              : match.gear.model;

          return (
            <div
              key={match.gear.id}
              className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4"
            >
              <Link href={`/pickleball/${match.gear.slug}`} className="group">
                <GearImage
                  imageUrl={match.gear.image_url}
                  alt={title}
                  brand={match.gear.brand}
                  className="mb-3 aspect-[4/3] rounded-lg"
                />
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  {match.gear.brand}
                </p>
                <h3 className="mt-1 text-sm font-semibold text-zinc-900 group-hover:text-emerald-700">
                  {title}
                </h3>
              </Link>

              <div className="mt-3">
                <SpecTags
                  brand={match.gear.brand}
                  model={match.gear.model}
                  specs={match.gear.specs}
                  siteMarket={siteMarket}
                />
              </div>

              {match.reasons.length > 0 && (
                <p className="mt-3 text-xs text-zinc-500">
                  {match.reasons.join(" · ")}
                </p>
              )}

              {offer && offer.effectivePrice > 1 ? (
                <>
                  <p className="mt-3 text-sm font-semibold text-emerald-700">
                    {formatPrice(offer.effectivePrice, offer.currency)}
                  </p>
                  <AffiliateLink
                    priceId={offer.priceId}
                    gearSlug={match.gear.slug}
                    retailerName={offer.retailerName}
                    pageType="product"
                    label={buyCtaLabel(offer.retailerName, siteMarket === "jp")}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    {buyCtaLabel(offer.retailerName, siteMarket === "jp")}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </AffiliateLink>
                </>
              ) : null}

              <div className="mt-4 flex gap-2">
                <Link
                  href={`/pickleball/${match.gear.slug}`}
                  className="flex-1 rounded-lg bg-zinc-100 px-3 py-2 text-center text-xs font-medium text-zinc-700 hover:bg-zinc-200"
                >
                  {copy.details}
                </Link>
                <Link
                  href={buildCompareUrl([currentGear.slug, match.gear.slug])}
                  className="flex-1 rounded-lg bg-zinc-900 px-3 py-2 text-center text-xs font-medium text-white hover:bg-zinc-700"
                >
                  {copy.compare}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
