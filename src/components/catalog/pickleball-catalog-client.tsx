"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters";
import { CatalogGearCard } from "@/components/catalog/catalog-gear-card";
import {
  buildCatalogIndex,
  filterCatalogIndex,
  getProfileFilterInventoryFromIndex,
  type CatalogGearIndexEntry,
} from "@/lib/catalog/catalog-index";
import {
  buildFilterSearchParams,
  getAvailableBrands,
  getBrandsWithInventory,
  parseCatalogFilters,
  PRICE_PRESETS_JPY,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { CatalogSortBar } from "@/components/catalog/catalog-sort-bar";
import {
  DEFAULT_CATALOG_SORT,
  parseCatalogSort,
  sortCatalogGears,
  type CatalogSortKey,
} from "@/lib/catalog/sort";
import type { DestinationCountry } from "@/lib/shipping";
import type { SiteMarket } from "@/lib/market/types";
import type { GearWithPrices } from "@/types/gear";

interface PickleballCatalogClientProps {
  gears: GearWithPrices[];
  destination: DestinationCountry;
  siteMarket: SiteMarket;
  initialFilters: CatalogFilters;
  initialSort: CatalogSortKey;
}

function syncUrl(filters: CatalogFilters, sort: CatalogSortKey) {
  const params = buildFilterSearchParams(filters);
  if (sort !== DEFAULT_CATALOG_SORT) {
    params.set("sort", sort);
  }
  const query = params.toString();
  const nextUrl = query ? `/pickleball?${query}` : "/pickleball";
  window.history.replaceState(null, "", nextUrl);
}

export function PickleballCatalogClient({
  gears,
  destination,
  siteMarket,
  initialFilters,
  initialSort,
}: PickleballCatalogClientProps) {
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState(initialSort);
  const isJapanSite = siteMarket === "jp";

  useEffect(() => {
    const params = Object.fromEntries(searchParams.entries());
    setFilters(parseCatalogFilters(params));
    setSort(parseCatalogSort(params.sort));
  }, [searchParams]);

  const catalogIndex = useMemo(
    () => buildCatalogIndex(gears, destination, siteMarket),
    [gears, destination, siteMarket],
  );

  const filteredGears = useMemo(
    () => filterCatalogIndex(catalogIndex, filters),
    [catalogIndex, filters],
  );

  const sortedGears = useMemo(
    () => sortCatalogGears(catalogIndex, filteredGears, sort),
    [catalogIndex, filteredGears, sort],
  );

  const profileInventory = useMemo(
    () => getProfileFilterInventoryFromIndex(catalogIndex),
    [catalogIndex],
  );

  const availableBrands = useMemo(() => getAvailableBrands(gears), [gears]);
  const brandsWithInventory = useMemo(
    () => getBrandsWithInventory(gears),
    [gears],
  );

  const handleApply = useCallback(
    (next: CatalogFilters) => {
      startTransition(() => {
        setFilters(next);
        syncUrl(next, sort);
      });
    },
    [sort],
  );

  const handleSortChange = useCallback(
    (nextSort: CatalogSortKey) => {
      startTransition(() => {
        setSort(nextSort);
        syncUrl(filters, nextSort);
      });
    },
    [filters],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <CatalogFiltersPanel
        filters={filters}
        availableBrands={availableBrands}
        brandsWithInventory={brandsWithInventory}
        profileInventory={profileInventory}
        siteMarket={siteMarket}
        resultCount={filteredGears.length}
        showProfileFilters
        pricePresets={isJapanSite ? PRICE_PRESETS_JPY : undefined}
        onApply={handleApply}
      />

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-500">
            {sortedGears.length} / {gears.length}{" "}
            {isJapanSite ? "本（国内取扱）" : "paddles"}
          </p>
        </div>

        <CatalogSortBar
          sort={sort}
          siteMarket={siteMarket}
          onChange={handleSortChange}
        />

        {sortedGears.length > 0 ? (
          <CatalogGearGrid
            entries={catalogIndex}
            gears={sortedGears}
            destination={destination}
            siteMarket={siteMarket}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <p className="font-medium text-zinc-900">
              {isJapanSite
                ? "条件に一致するパドルがありません"
                : "No paddles match your filters"}
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              {isJapanSite
                ? "フィルターを変更するか、クリアしてください。"
                : "Try changing filters or clear them."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function CatalogGearGrid({
  entries,
  gears,
  destination,
  siteMarket,
}: {
  entries: CatalogGearIndexEntry[];
  gears: GearWithPrices[];
  destination: DestinationCountry;
  siteMarket: SiteMarket;
}) {
  const entryById = useMemo(
    () => new Map(entries.map((entry) => [entry.gear.id, entry])),
    [entries],
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {gears.map((gear) => (
        <CatalogGearCard
          key={gear.id}
          gear={gear}
          destination={destination}
          siteMarket={siteMarket}
          offer={entryById.get(gear.id)?.offer}
          profileTags={entryById.get(gear.id)?.profileTags}
        />
      ))}
    </div>
  );
}
