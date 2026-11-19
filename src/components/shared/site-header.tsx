import Link from "next/link";
import { ENABLED_SPORTS } from "@/lib/sports";
import { getSiteMarket } from "@/lib/market";
import { CompareNavLink } from "@/components/compare/compare-nav-link";
import { isIntlEditionEnabled } from "@/lib/market/config";
import { MarketSwitcher } from "@/components/shared/market-switcher";
import { SiteLogo } from "@/components/shared/site-logo";

export async function SiteHeader() {
  const market = await getSiteMarket();
  const isJapanSite = market === "jp";

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-2 sm:flex sm:h-14 sm:items-center sm:justify-between sm:gap-4 sm:py-0">
        <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
          <SiteLogo market={market} />
          <nav className="flex shrink-0 items-center gap-3 sm:hidden">
            <Link
              href="/pickleball"
              className="text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-900"
            >
              {isJapanSite ? "一覧" : "Catalog"}
            </Link>
            <Link
              href="/pickleball/deals"
              className={
                isJapanSite
                  ? "rounded-full bg-emerald-600 px-3 py-1 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  : "text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-900"
              }
            >
              {isJapanSite ? "今すぐ買う" : "Deals"}
            </Link>
            {isJapanSite ? (
              <Link
                href="/pickleball/guide/osusume"
                className="text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-900"
              >
                おすすめ
              </Link>
            ) : null}
            <CompareNavLink
              siteMarket={market}
              className="text-zinc-600"
            />
          </nav>
        </div>

        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2 sm:mt-0 sm:gap-3">
          {isIntlEditionEnabled() ? (
            <MarketSwitcher currentMarket={market} />
          ) : null}
          <nav className="hidden items-center gap-4 sm:flex">
            <Link
              href="/pickleball"
              className="text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-900"
            >
              {isJapanSite ? "パドル一覧" : "Catalog"}
            </Link>
            <Link
              href="/pickleball/deals"
              className={
                isJapanSite
                  ? "rounded-full bg-emerald-600 px-3 py-1 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
                  : "text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-900"
              }
            >
              {isJapanSite ? "今すぐ買う" : "Deals"}
            </Link>
            {isJapanSite ? (
              <Link
                href="/pickleball/guide/osusume"
                className="text-sm font-medium text-zinc-700 transition-colors hover:text-zinc-900"
              >
                おすすめ
              </Link>
            ) : null}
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
