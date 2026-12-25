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
        <SiteLogo market={market} />

        <nav
          className="flex items-center justify-end gap-2 pt-2 sm:hidden"
          aria-label={isJapanSite ? "メインメニュー" : "Main menu"}
        >
          <Link
            href="/pickleball/deals"
            className={
              isJapanSite
                ? "shrink-0 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                : "shrink-0 text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-900"
            }
          >
            {isJapanSite ? "今すぐ買う" : "Deals"}
          </Link>
          {isJapanSite ? (
            <Link
              href="/pickleball/guide/osusume"
              className="shrink-0 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-900"
            >
              おすすめ
            </Link>
          ) : null}
          <CompareNavLink
            siteMarket={market}
            className="shrink-0 text-xs text-zinc-600"
          />
        </nav>

        <div className="mt-2 hidden min-w-0 flex-wrap items-center gap-2 sm:mt-0 sm:flex sm:gap-3">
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
