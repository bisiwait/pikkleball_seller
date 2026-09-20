import Link from "next/link";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import { formatPrice, formatPriceRange } from "@/lib/format";
import { getLowestOffer } from "@/lib/catalog/filters";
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
  destination,
  siteMarket = "intl",
  offer: offerProp,
  profileTags,
}: CatalogGearCardProps) {
  const offer = offerProp ?? getLowestOffer(gear, destination);

  return (
    <Link
      href={`/pickleball/${gear.slug}`}
      className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:border-emerald-300 hover:shadow-md"
    >
      <GearImage
        imageUrl={gear.image_url}
        alt={`${gear.brand} ${gear.model}`}
        brand={gear.brand}
        className="mb-4 aspect-[4/3] rounded-lg"
      />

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
  );
}
