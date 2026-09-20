import type { Metadata } from "next";
import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters";
import { CatalogGearCard } from "@/components/catalog/catalog-gear-card";
import { DestinationSelector } from "@/components/shared/destination-selector";
import {
  filterGears,
  getAvailableBrands,
  getBrandsWithInventory,
  parseCatalogFilters,
  PRICE_PRESETS_JPY,
} from "@/lib/catalog/filters";
import { getPickleballCatalog } from "@/lib/data/gears";
import { getSiteMarket } from "@/lib/market";
import { getDestinationCountry } from "@/lib/shipping/server";

export const metadata: Metadata = {
  title: "Pickleball Paddles — GearCompare",
  description:
    "Search and compare pickleball paddle prices across retailers. Filter by brand, core thickness, shape, and price.",
};

interface PickleballCatalogPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PickleballCatalogPage({
  searchParams,
}: PickleballCatalogPageProps) {
  const params = await searchParams;
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const isJapanSite = market === "jp";
  const filters = parseCatalogFilters(params);
  const allGears = await getPickleballCatalog();
  const filteredGears = filterGears(allGears, filters, destination);
  const availableBrands = getAvailableBrands(allGears);
  const brandsWithInventory = getBrandsWithInventory(allGears);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-emerald-700">
              Pickleball
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
              {isJapanSite ? "国内ショップ価格比較" : "Paddle Price Comparison"}
            </h1>
            <p className="mt-2 text-zinc-600">
              {isJapanSite
                ? "Amazon.co.jp・楽天市場の価格比較。プレースタイル・世代・素材でも絞り込めます。"
                : "配送先を選んで概算総額（商品代＋送料目安）で比較できます。関税・為替は含みません。"}
            </p>
          </div>
          {!isJapanSite ? (
            <DestinationSelector value={destination} className="sm:hidden" />
          ) : null}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <CatalogFiltersPanel
          filters={filters}
          availableBrands={availableBrands}
          brandsWithInventory={brandsWithInventory}
          catalogGears={allGears}
          showProfileFilters={isJapanSite}
          pricePresets={isJapanSite ? PRICE_PRESETS_JPY : undefined}
        />

        <section>
          <p className="mb-4 text-sm text-zinc-500">
            {filteredGears.length} / {allGears.length}{" "}
            {isJapanSite ? "本（国内取扱）" : "paddles"}
          </p>

          {filteredGears.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredGears.map((gear) => (
                <CatalogGearCard
                  key={gear.id}
                  gear={gear}
                  destination={destination}
                  siteMarket={market}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
              <p className="font-medium text-zinc-900">
                条件に一致するパドルがありません
              </p>
              <p className="mt-2 text-sm text-zinc-500">
                フィルターを変更するか、クリアしてください。
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
