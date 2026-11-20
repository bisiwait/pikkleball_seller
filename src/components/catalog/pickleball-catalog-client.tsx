"use client";

import Link from "next/link";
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
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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
                  className="inline-flex items-center justify-center rounded-lg border border-emerald-600 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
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
                  className="font-medium text-emerald-700 hover:underline"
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
          </div>
        )}
      </section>
    </div>
  );
}
