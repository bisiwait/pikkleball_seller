import Link from "next/link";
import { ENABLED_SPORTS } from "@/lib/sports";
import { getSiteMarket, MARKET_SITE_NAMES } from "@/lib/market";
import { getDestinationCountry } from "@/lib/shipping/server";
import { DestinationSelector } from "@/components/shared/destination-selector";
import { MarketSwitcher } from "@/components/shared/market-switcher";
import { CompareNavLink } from "@/components/compare/compare-nav-link";

export async function SiteHeader() {
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const isJapanSite = market === "jp";

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-2 sm:flex sm:h-14 sm:items-center sm:justify-between sm:gap-4 sm:py-0">
        <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
          <Link
            href="/"
            className="min-w-0 truncate text-sm font-semibold tracking-tight"
          >
            {MARKET_SITE_NAMES[market]}
          </Link>
          <nav className="flex shrink-0 items-center gap-3 sm:hidden">
            <Link
              href="/pickleball"
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {isJapanSite ? "ピックルボール" : "Pickleball"}
            </Link>
            <Link
              href="/pickleball/deals"
              className="text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-900"
            >
              {isJapanSite ? "セール" : "Deals"}
            </Link>
            <CompareNavLink
              siteMarket={market}
              className="text-zinc-600"
            />
          </nav>
        </div>

        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2 sm:mt-0 sm:gap-3">
          <MarketSwitcher currentMarket={market} />
          {!isJapanSite ? (
            <DestinationSelector
              value={destination}
              className="min-w-0 max-w-full text-xs sm:text-sm"
            />
          ) : null}
          <nav className="hidden items-center gap-4 sm:flex">
            <Link
              href="/pickleball"
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {isJapanSite ? "ピックルボール" : "Pickleball"}
            </Link>
            <Link
              href="/pickleball/deals"
              className="text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-900"
            >
              {isJapanSite ? "セール" : "Deals"}
            </Link>
            <CompareNavLink
              siteMarket={market}
              className="text-zinc-600"
            />
            {ENABLED_SPORTS.filter((sport) => sport.slug !== "pickleball").map(
              (sport) => (
                <Link
                  key={sport.slug}
                  href={`/${sport.slug}`}
                  className="text-sm text-zinc-400"
                >
                  {sport.name}
                </Link>
              ),
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
