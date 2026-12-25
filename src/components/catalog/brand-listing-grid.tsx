import { JpMarketplaceSearchButtons } from "@/components/detail/jp-marketplace-search-buttons";
import type { BrandListingCardDTO } from "@/lib/catalog/brand-listing-card";
import { TAP, TAP_FILLED } from "@/lib/ui/touch-classes";

const OUTBOUND_REL = "noopener noreferrer nofollow sponsored";

interface BrandListingGridProps {
  cards: BrandListingCardDTO[];
  jpShowAmazonSearch: boolean;
}

function ListingThumbnail({
  imageUrl,
  alt,
  brand,
}: {
  imageUrl: string | null;
  alt: string;
  brand: string;
}) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        width={320}
        height={240}
        loading="lazy"
        decoding="async"
        className="mb-2 aspect-square w-full rounded-lg border border-zinc-100 bg-white object-contain p-2 sm:mb-4 sm:aspect-[4/3]"
      />
    );
  }
  return (
    <div className="mb-4 flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-gradient-to-br from-zinc-100 to-zinc-200 text-sm font-medium text-zinc-400">
      {brand}
    </div>
  );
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
    <article className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-3 transition-all hover:border-teal-300 hover:shadow-md sm:p-4">
      <a
        href={productHref}
        className="flex flex-1 flex-col rounded-lg active:opacity-95"
      >
        <ListingThumbnail
          imageUrl={card.imageUrl}
          alt={card.title}
          brand={card.brand}
        />
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {card.brand}
        </p>
        <h2 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900 group-hover:text-teal-800 sm:text-base">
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
      </a>

      {card.price ? (
        <a
          href={`/api/redirect/${card.price.priceId}`}
          target="_blank"
          rel={OUTBOUND_REL}
          className={`${TAP_FILLED} ${TAP} mt-3 inline-flex w-full items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:bg-emerald-800`}
        >
          {card.price.buyLabel}
          <span className="sr-only">（外部サイト）</span>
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
    <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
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