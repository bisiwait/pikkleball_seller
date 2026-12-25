"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CatalogBottomSheet } from "@/components/catalog/catalog-bottom-sheet";
import { CatalogFiltersPanel } from "@/components/catalog/catalog-filters";
import { CatalogGearCard } from "@/components/catalog/catalog-gear-card";
import { CatalogMobileToolbar } from "@/components/catalog/catalog-mobile-toolbar";
import type { CatalogCardDTO } from "@/lib/catalog/catalog-card";
import {
  buildFilterSearchParams,
  filtersAreActive,
  parseCatalogFilters,
  PRICE_PRESETS,
  PRICE_PRESETS_JPY,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { CatalogSortBar } from "@/components/catalog/catalog-sort-bar";
import {
  DEFAULT_CATALOG_SORT,
  getCatalogSortOptions,
  parseCatalogSort,
  type CatalogSortKey,
} from "@/lib/catalog/sort";
import type { PlayStyle } from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";
import { TAP } from "@/lib/ui/touch-classes";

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
  hiddenCardCount: number;
  viewAll: boolean;
  showListCta: boolean;
  profileInventory: ProfileInventoryPayload;
  availableBrands: string[];
  brandsWithInventory: string[];
  siteMarket: SiteMarket;
  initialFilters: CatalogFilters;
  initialSort: CatalogSortKey;
}

function buildCatalogUrl(
  filters: CatalogFilters,
  sort: CatalogSortKey,
  viewAll = false,
): string {
  const params = buildFilterSearchParams(filters);
  if (sort !== DEFAULT_CATALOG_SORT) {
    params.set("sort", sort);
  }
  if (viewAll) {
    params.set("view", "all");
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

function countActiveFilters(
  filters: CatalogFilters,
  pricePresets: typeof PRICE_PRESETS_JPY,
): number {
  const activePricePreset = pricePresets.find(
    (preset) =>
      preset.min === filters.minPrice && preset.max === filters.maxPrice,
  )?.label;

  return [
    filters.query.trim(),
    filters.brands.length,
    filters.playStyles.length,
    filters.generations.length,
    filters.thickness.length,
    filters.shapes.length,
    filters.surfaces.length,
    filters.cores.length,
    filters.dealsOnly ? "deals" : "",
    activePricePreset ?? "",
  ].filter(Boolean).length;
}

export function PickleballCatalogClient({
  cards,
  resultCount,
  totalCount,
  hiddenCardCount,
  viewAll,
  showListCta,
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
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const isJapanSite = siteMarket === "jp";
  const inventory = toProfileInventory(profileInventory);
  const inventoryBrands = new Set(
    brandsWithInventory.map((brand) => brand.toLowerCase()),
  );
  const pricePresets = isJapanSite ? PRICE_PRESETS_JPY : undefined;

  const activeFilterCount = useMemo(
    () =>
      countActiveFilters(
        filters,
        (pricePresets ?? PRICE_PRESETS) as typeof PRICE_PRESETS_JPY,
      ),
    [filters, pricePresets],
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
      setSortSheetOpen(false);
    },
    [navigate, filters],
  );

  const sortOptions = getCatalogSortOptions(siteMarket);

  return (
  <>
    <div
      className={`grid gap-8 pb-20 lg:grid-cols-[260px_1fr] lg:pb-0 transition-opacity duration-200 ${isPending ? "pointer-events-none opacity-60" : ""}`}
    >
      <div className="hidden lg:block">
        <CatalogFiltersPanel
          filters={filters}
          availableBrands={availableBrands}
          brandsWithInventory={inventoryBrands}
          profileInventory={inventory}
          siteMarket={siteMarket}
          resultCount={resultCount}
          showProfileFilters
          pricePresets={pricePresets}
          onApply={handleApply}
        />
      </div>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-500">
            {resultCount} / {totalCount}{" "}
            {isJapanSite ? "本（国内取扱）" : "paddles"}
          </p>
        </div>

        <div className="hidden lg:block">
          <CatalogSortBar
            sort={sort}
            siteMarket={siteMarket}
            onChange={handleSortChange}
          />
        </div>

        {cards.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {cards.map((card) => (
                <CatalogGearCard
                  key={card.id}
                  card={card}
                  siteMarket={siteMarket}
                />
              ))}
            </div>
            {hiddenCardCount > 0 && !viewAll ? (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href={buildCatalogUrl(filters, sort, true)}
                  className="inline-flex items-center justify-center rounded-lg border border-teal-700 bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
                >
                  {isJapanSite
                    ? `もっと表示する（あと${hiddenCardCount}件）`
                    : `Show more (${hiddenCardCount})`}
                </Link>
                {showListCta ? (
                  <Link
                    href="/pickleball/list"
                    className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-700"
                  >
                    {isJapanSite
                      ? `すべてのパドルを見る（${totalCount}本）`
                      : `View all paddles (${totalCount})`}
                  </Link>
                ) : null}
              </div>
            ) : null}
            {viewAll && showListCta ? (
              <p className="mt-6 text-center text-sm">
                <Link
                  href="/pickleball/list"
                  className="font-medium text-teal-700 hover:underline"
                >
                  {isJapanSite
                    ? `全モデル一覧（${totalCount}本）でテキスト検索`
                    : `Full paddle list (${totalCount})`}
                </Link>
              </p>
            ) : null}
          </>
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
            {filtersAreActive(filters) ? (
              <button
                type="button"
                onClick={() =>
                  handleApply({
                    brands: [],
                    thickness: [],
                    shapes: [],
                    playStyles: [],
                    generations: [],
                    surfaces: [],
                    cores: [],
                    query: "",
                    dealsOnly: false,
                    minPrice: undefined,
                    maxPrice: undefined,
                  })
                }
                className={`${TAP} mt-4 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700`}
              >
                {isJapanSite ? "フィルターをクリア" : "Clear filters"}
              </button>
            ) : null}
          </div>
        )}
      </section>
    </div>

    <CatalogMobileToolbar
      siteMarket={siteMarket}
      activeFilterCount={activeFilterCount}
      onOpenFilters={() => setFilterSheetOpen(true)}
      onOpenSort={() => setSortSheetOpen(true)}
    />

    <CatalogBottomSheet
      open={filterSheetOpen}
      title={isJapanSite ? "絞り込み" : "Filters"}
      onClose={() => setFilterSheetOpen(false)}
    >
      <CatalogFiltersPanel
        filters={filters}
        availableBrands={availableBrands}
        brandsWithInventory={inventoryBrands}
        profileInventory={inventory}
        siteMarket={siteMarket}
        resultCount={resultCount}
        showProfileFilters
        pricePresets={pricePresets}
        onApply={(next) => {
          handleApply(next);
        }}
        sheetMode
        hideSharePanel
      />
      <button
        type="button"
        onClick={() => setFilterSheetOpen(false)}
        className={`${TAP} mt-4 w-full rounded-lg bg-teal-700 py-3 text-sm font-semibold text-white`}
      >
        {isJapanSite ? "この条件で表示" : "Apply"}
      </button>
    </CatalogBottomSheet>

    <CatalogBottomSheet
      open={sortSheetOpen}
      title={isJapanSite ? "並び替え" : "Sort"}
      onClose={() => setSortSheetOpen(false)}
    >
      <ul className="space-y-2">
        {sortOptions.map((option) => (
          <li key={option.value}>
            <button
              type="button"
              onClick={() => handleSortChange(option.value)}
              className={`${TAP} flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm ${
                sort === option.value
                  ? "border-teal-600 bg-teal-50 font-semibold text-teal-900"
                  : "border-zinc-200 bg-white text-zinc-800"
              }`}
            >
              {option.label}
            </button>
          </li>
        ))}
      </ul>
    </CatalogBottomSheet>
  </>
  );
}