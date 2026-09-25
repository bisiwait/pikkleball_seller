import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { CompareToggleButton } from "@/components/compare/compare-toggle-button";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import { getDiscountPercent, hasActiveDeal } from "@/lib/catalog/deals";
import { formatPrice, formatPriceRange } from "@/lib/format";
import type { DestinationCountry } from "@/lib/shipping";
import type { SiteMarket } from "@/lib/market/types";
import type { GearWithPrices, LowestOffer } from "@/types/gear";

interface CatalogGearCardProps {
  gear: GearWithPrices;
  destination: DestinationCountry;
  siteMarket?: SiteMarket;
  offer?: LowestOffer | null;
  profileTags?: string[];
}

export function CatalogGearCard({
  gear,
  siteMarket = "intl",
  offer: offerProp,
  profileTags,
}: CatalogGearCardProps) {
  const offer = offerProp;
  const discountPercent = offer ? getDiscountPercent(offer) : null;
  const showDealBadge = hasActiveDeal(offer);

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:border-emerald-300 hover:shadow-md">
      <Link href={`/pickleball/${gear.slug}`} className="flex flex-1 flex-col">
        <div className="relative">
          <GearImage
            imageUrl={gear.image_url}
            alt={`${gear.brand} ${gear.model}`}
            brand={gear.brand}
            className="mb-4 aspect-[4/3] rounded-lg"
          />
          {showDealBadge && (
            <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {discountPercent != null ? `${discountPercent}% OFF` : "クーポン"}
            </span>
          )}
        </div>

        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {gear.brand}
        </p>
        <h2 className="mt-1 text-base font-semibold text-zinc-900 group-hover:text-emerald-700">
          {gear.model}
        </h2>

        <div className="mt-3">
          <SpecTags
            brand={gear.brand}
            model={gear.model}
            specs={gear.specs}
            siteMarket={siteMarket}
            profileTags={profileTags}
          />
        </div>

        {offer ? (
          <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 ring-1 ring-emerald-100">
            {offer.usesLandedPrice &&
            offer.landedMin != null &&
            offer.landedMax != null ? (
              <>
                <p className="text-xs font-medium text-emerald-800">
                  概算総額:{" "}
                  {formatPriceRange(
                    offer.landedMin,
                    offer.landedMax,
                    offer.currency,
                  )}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700/80">
                  商品 {formatPrice(offer.effectivePrice, offer.currency)} ·{" "}
                  {offer.retailerName}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-emerald-800">
                  商品価格: {formatPrice(offer.effectivePrice, offer.currency)}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700/80">
                  {offer.retailerName}
                  {offer.couponCode ? " · クーポン適用済" : ""}
                  {!offer.shipsToDestination ? " · 送料要確認" : ""}
                </p>
              </>
            )}
          </div>
        ) : (
          <p className="mt-4 text-xs text-zinc-400">価格情報なし</p>
        )}
      </Link>

      {offer ? (
        <AffiliateLink
          priceId={offer.priceId}
          gearSlug={gear.slug}
          retailerName={offer.retailerName}
          pageType="catalog"
          label="最安で購入"
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
        >
          最安で購入
          <ExternalLink className="h-3.5 w-3.5" />
        </AffiliateLink>
      ) : null}

      <CompareToggleButton
        slug={gear.slug}
        brand={gear.brand}
        model={gear.model}
        siteMarket={siteMarket}
        variant="card"
        className="mt-2"
      />
    </article>
  );
}
