import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { GearImage } from "@/components/gear/gear-image";
import { JpMarketplaceSearchButtons } from "@/components/detail/jp-marketplace-search-buttons";
import type { BrandListingCardDTO } from "@/lib/catalog/brand-listing-card";
import { TAP, TAP_CARD, TAP_FILLED } from "@/lib/ui/touch-classes";

const OUTBOUND_REL = "noopener noreferrer nofollow sponsored";

interface BrandListingGridProps {
  cards: BrandListingCardDTO[];
  jpShowAmazonSearch: boolean;
}

function BrandListingCard({
  card,
  jpShowAmazonSearch,
}: {
  card: BrandListingCardDTO;
  jpShowAmazonSearch: boolean;
}) {
  const productHref = `/pickleball/${card.slug}`;

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:border-emerald-300 hover:shadow-md">
      <Link
        href={productHref}
        className={`${TAP_CARD} flex flex-1 flex-col active:opacity-95`}
      >
        <GearImage
          imageUrl={card.imageUrl}
          alt={card.title}
          brand={card.brand}
          className="mb-4 aspect-[4/3] rounded-lg"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
        />
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {card.brand}
        </p>
        <h2 className="mt-1 text-base font-semibold text-zinc-900 group-hover:text-emerald-700">
          {card.title}
        </h2>
        {card.tagLabels.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {card.tagLabels.map((label) => (
              <li
                key={label}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600"
              >
                {label}
              </li>
            ))}
          </ul>
        ) : null}
        {card.price ? (
          <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 ring-1 ring-emerald-100">
            <p className="text-xs font-medium text-emerald-800">
              {card.price.primaryLine}
            </p>
            <p className="mt-0.5 text-xs text-emerald-700/80">
              {card.price.secondaryLine}
            </p>
            {card.price.freshnessLine ? (
              <p className="mt-1.5 text-xs text-emerald-800/70">
                {card.price.freshnessLine}
              </p>
            ) : null}
          </div>
        ) : card.showSearchFallback ? (
          <p className="mt-4 text-xs text-zinc-500">国内価格は順次追加中です</p>
        ) : null}
      </Link>

      {card.price ? (
        <a
          href={`/api/redirect/${card.price.priceId}`}
          target="_blank"
          rel={OUTBOUND_REL}
          className={`${TAP_FILLED} ${TAP} mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:bg-emerald-800`}
        >
          {card.price.buyLabel}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
      ) : card.showSearchFallback ? (
        <JpMarketplaceSearchButtons
          gearSlug={card.slug}
          showAmazon={jpShowAmazonSearch}
          layout="stacked"
          className="mt-3 w-full"
        />
      ) : null}
    </article>
  );
}

/** Server-only brand grid — no per-card client islands (smaller RSC payload). */
export function BrandListingGrid({ cards, jpShowAmazonSearch }: BrandListingGridProps) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <BrandListingCard
          key={card.slug}
          card={card}
          jpShowAmazonSearch={jpShowAmazonSearch}
        />
      ))}
    </div>
  );
}