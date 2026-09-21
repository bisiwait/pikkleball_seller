import Link from "next/link";
import { ENABLED_SPORTS } from "@/lib/sports";
import { getSiteMarket, MARKET_SITE_NAMES } from "@/lib/market";
import { getDestinationCountry } from "@/lib/shipping/server";
import { DestinationSelector } from "@/components/shared/destination-selector";
import { MarketSwitcher } from "@/components/shared/market-switcher";

export async function SiteHeader() {
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const isJapanSite = market === "jp";

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="shrink-0 text-sm font-semibold tracking-tight">
          {MARKET_SITE_NAMES[market]}
        </Link>
        <div className="flex items-center gap-3">
          <MarketSwitcher currentMarket={market} className="hidden sm:inline-flex" />
          {!isJapanSite ? (
            <DestinationSelector
              value={destination}
              className="hidden sm:inline-flex"
            />
          ) : null}
          <nav className="flex items-center gap-4">
            <Link
              href="/pickleball"
              className="text-sm text-zinc-600 transition-colors hover:text-zinc-900"
            >
              {isJapanSite ? "ピックルボール" : "Pickleball"}
            </Link>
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
