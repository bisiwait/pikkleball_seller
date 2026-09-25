"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters";
import { CatalogGearCard } from "@/components/catalog/catalog-gear-card";
import type { CatalogCardDTO } from "@/lib/catalog/catalog-card";
import {
  buildFilterSearchParams,
  parseCatalogFilters,
  PRICE_PRESETS_JPY,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { CatalogSortBar } from "@/components/catalog/catalog-sort-bar";
import {
  DEFAULT_CATALOG_SORT,
  parseCatalogSort,
  type CatalogSortKey,
} from "@/lib/catalog/sort";
import type { PlayStyle } from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";

interface ProfileInventoryPayload {
  playStyles: PlayStyle[];
  generations: string[];
  surfaces: string[];
  cores: string[];
}

interface PickleballCatalogClientProps {
  cards: CatalogCardDTO[];
  resultCount: number;
  totalCount: number;
  profileInventory: ProfileInventoryPayload;
  availableBrands: string[];
  brandsWithInventory: string[];
  siteMarket: SiteMarket;
  initialFilters: CatalogFilters;
  initialSort: CatalogSortKey;
}

function buildCatalogUrl(filters: CatalogFilters, sort: CatalogSortKey): string {
  const params = buildFilterSearchParams(filters);
  if (sort !== DEFAULT_CATALOG_SORT) {
    params.set("sort", sort);
  }
  const query = params.toString();
  return query ? `/pickleball?${query}` : "/pickleball";
}

function toProfileInventory(raw: ProfileInventoryPayload) {
  return {
    playStyles: new Set(raw.playStyles),
    generations: new Set(raw.generations),
    surfaces: new Set(raw.surfaces),
    cores: new Set(raw.cores),
  };
}

export function PickleballCatalogClient({
  cards,
  resultCount,
  totalCount,
  profileInventory,
  availableBrands,
  brandsWithInventory,
  siteMarket,
  initialFilters,
  initialSort,
}: PickleballCatalogClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState(initialSort);
  const isJapanSite = siteMarket === "jp";
  const inventory = toProfileInventory(profileInventory);
  const inventoryBrands = new Set(
    brandsWithInventory.map((brand) => brand.toLowerCase()),
  );

  useEffect(() => {
    const params = Object.fromEntries(searchParams.entries());
    setFilters(parseCatalogFilters(params));
    setSort(parseCatalogSort(params.sort));
  }, [searchParams]);

  const navigate = useCallback(
    (nextFilters: CatalogFilters, nextSort: CatalogSortKey) => {
      startTransition(() => {
        router.replace(buildCatalogUrl(nextFilters, nextSort), { scroll: false });
      });
    },
    [router],
  );

  const handleApply = useCallback(
    (next: CatalogFilters) => {
      setFilters(next);
      navigate(next, sort);
    },
    [navigate, sort],
  );

  const handleSortChange = useCallback(
    (nextSort: CatalogSortKey) => {
      setSort(nextSort);
      navigate(filters, nextSort);
    },
    [navigate, filters],
  );

  return (
    <div
      className={`grid gap-8 lg:grid-cols-[260px_1fr] transition-opacity duration-200 ${isPending ? "pointer-events-none opacity-60" : ""}`}
    >
      <CatalogFiltersPanel
        filters={filters}
        availableBrands={availableBrands}
        brandsWithInventory={inventoryBrands}
        profileInventory={inventory}
        siteMarket={siteMarket}
        resultCount={resultCount}
        showProfileFilters
        pricePresets={isJapanSite ? PRICE_PRESETS_JPY : undefined}
        onApply={handleApply}
      />

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-500">
            {resultCount} / {totalCount}{" "}
            {isJapanSite ? "本（国内取扱）" : "paddles"}
          </p>
        </div>

        <CatalogSortBar
          sort={sort}
          siteMarket={siteMarket}
          onChange={handleSortChange}
        />

        {cards.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <CatalogGearCard
                key={card.id}
                card={card}
                siteMarket={siteMarket}
              />
            ))}
          </div>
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
