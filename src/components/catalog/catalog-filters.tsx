"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  brandHasInventory,
  filtersAreActive,
  PRICE_PRESETS,
  SHAPE_OPTIONS,
  THICKNESS_OPTIONS,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import {
  getCoreFilterOptions,
  getGenerationOptions,
  getPlayStyleOptions,
  getSurfaceFilterOptions,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import { formatShape, formatShapeJa } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import { CatalogSharePanel } from "@/components/catalog/catalog-share-panel";

interface ProfileInventory {
  playStyles: Set<PlayStyle>;
  generations: Set<string>;
  surfaces: Set<string>;
  cores: Set<string>;
}

interface CatalogFiltersProps {
  filters: CatalogFilters;
  availableBrands: string[];
  brandsWithInventory: Set<string>;
  profileInventory: ProfileInventory;
  siteMarket?: SiteMarket;
  showProfileFilters?: boolean;
  resultCount?: number;
  onApply: (filters: CatalogFilters) => void;
  pricePresets?: readonly {
    label: string;
    min: number | undefined;
    max: number | undefined;
  }[];
}

const FILTER_COPY = {
  jp: {
    title: "絞り込み",
    clear: "クリア",
    keyword: "キーワード",
    keywordPlaceholder: "例: Hyperion 攻撃型 カーボン",
    keywordHint: "入力後すぐに絞り込みます",
    brand: "ブランド",
    playStyle: "プレースタイル",
    generation: "世代",
    thickness: "コア厚",
    shape: "形状",
    surface: "フェイス素材",
    core: "コア素材",
    price: "実質価格帯",
    deals: "クーポン・セールのみ",
    compareLink: "パドル比較ページへ",
  },
  intl: {
    title: "Filters",
    clear: "Clear",
    keyword: "Keywords",
    keywordPlaceholder: "e.g. Hyperion power carbon",
    keywordHint: "Filters update as you type",
    brand: "Brand",
    playStyle: "Play Style",
    generation: "Generation",
    thickness: "Core Thickness",
    shape: "Shape",
    surface: "Face Material",
    core: "Core Material",
    price: "Price Range",
    deals: "Coupons & deals only",
    compareLink: "Open compare page",
  },
} as const;

function toggleValue<T extends string | number>(
  list: T[],
  value: T,
): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

const EMPTY_FILTERS: CatalogFilters = {
  brands: [],
  thickness: [],
  shapes: [],
  playStyles: [],
  generations: [],
  surfaces: [],
  cores: [],
  query: "",
  dealsOnly: false,
};

export function CatalogFiltersPanel({
  filters,
  availableBrands,
  brandsWithInventory,
  profileInventory,
  siteMarket = "jp",
  showProfileFilters = true,
  resultCount = 0,
  onApply,
  pricePresets = PRICE_PRESETS,
}: CatalogFiltersProps) {
  const [queryInput, setQueryInput] = useState(filters.query);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const copy = FILTER_COPY[siteMarket];
  const playStyleOptions = getPlayStyleOptions(siteMarket);
  const generationOptions = getGenerationOptions(siteMarket);
  const surfaceOptions = getSurfaceFilterOptions(siteMarket);
  const coreOptions = getCoreFilterOptions(siteMarket);

  useEffect(() => {
    setQueryInput(filters.query);
  }, [filters.query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextQuery = queryInput.trim();
      if (nextQuery !== filtersRef.current.query) {
        onApply({ ...filtersRef.current, query: nextQuery });
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [queryInput, onApply]);

  function clearAll() {
    setQueryInput("");
    onApply(EMPTY_FILTERS);
  }

  const activePricePreset = pricePresets.find(
    (preset) =>
      preset.min === filters.minPrice && preset.max === filters.maxPrice,
  )?.label;

  const activeFilterCount = [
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

  return (
    <aside className="rounded-xl border border-zinc-200 bg-white p-4 lg:space-y-6 lg:p-5">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3 lg:border-b-0 lg:pb-0">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-zinc-900">{copy.title}</h2>
          {activeFilterCount > 0 ? (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 lg:hidden">
              {activeFilterCount}
            </span>
          ) : null}
        </div>
        {filtersAreActive(filters) && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-zinc-500 hover:text-zinc-900"
          >
            {copy.clear}
          </button>
        )}
      </div>

      <div className="divide-y divide-zinc-100 lg:space-y-6 lg:divide-y-0">
      {showProfileFilters ? (
        <FilterSection
          title={copy.keyword}
          defaultOpen
          activeCount={filters.query.trim() ? 1 : 0}
        >
          <input
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder={copy.keywordPlaceholder}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <p className="mt-2 text-xs text-zinc-400">{copy.keywordHint}</p>
        </FilterSection>
      ) : null}

      <FilterSection title={copy.brand} activeCount={filters.brands.length}>
        <div className="space-y-2">
          {availableBrands.map((brand) => {
            const hasInventory = brandHasInventory(brand, brandsWithInventory);
            const isChecked = filters.brands.some(
              (selected) => selected.toLowerCase() === brand.toLowerCase(),
            );

            return (
              <label
                key={brand}
                className={`flex items-center gap-2 text-sm ${
                  hasInventory ? "text-zinc-900" : "text-zinc-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  disabled={!hasInventory}
                  onChange={() =>
                    onApply({
                      ...filters,
                      brands: toggleValue(filters.brands, brand),
                    })
                  }
                  className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                />
                {brand}
              </label>
            );
          })}
        </div>
      </FilterSection>

      {showProfileFilters ? (
        <FilterSection
          title={copy.playStyle}
          activeCount={filters.playStyles.length}
        >
          <div className="flex flex-wrap gap-2">
            {playStyleOptions.map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                active={filters.playStyles.includes(option.value)}
                disabled={!profileInventory.playStyles.has(option.value)}
                onClick={() =>
                  onApply({
                    ...filters,
                    playStyles: toggleValue(filters.playStyles, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {showProfileFilters ? (
        <FilterSection
          title={copy.generation}
          activeCount={filters.generations.length}
        >
          <div className="flex flex-wrap gap-2">
            {generationOptions.map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                active={filters.generations.includes(option.value)}
                disabled={!profileInventory.generations.has(option.value)}
                onClick={() =>
                  onApply({
                    ...filters,
                    generations: toggleValue(filters.generations, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      <FilterSection title={copy.thickness} activeCount={filters.thickness.length}>
        <div className="flex flex-wrap gap-2">
          {THICKNESS_OPTIONS.map((value) => (
            <FilterChip
              key={value}
              label={`${value}mm`}
              active={filters.thickness.includes(value)}
              onClick={() =>
                onApply({
                  ...filters,
                  thickness: toggleValue(filters.thickness, value),
                })
              }
            />
          ))}
        </div>
      </FilterSection>

      <FilterSection title={copy.shape} activeCount={filters.shapes.length}>
        <div className="flex flex-wrap gap-2">
          {SHAPE_OPTIONS.map((shape) => (
            <FilterChip
              key={shape}
              label={
                siteMarket === "jp" ? formatShapeJa(shape) : formatShape(shape)
              }
              active={filters.shapes.includes(shape)}
              onClick={() =>
                onApply({
                  ...filters,
                  shapes: toggleValue(filters.shapes, shape),
                })
              }
            />
          ))}
        </div>
      </FilterSection>

      {showProfileFilters ? (
        <FilterSection title={copy.surface} activeCount={filters.surfaces.length}>
          <div className="flex flex-wrap gap-2">
            {surfaceOptions.map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                active={filters.surfaces.includes(option.value)}
                disabled={!profileInventory.surfaces.has(option.value)}
                onClick={() =>
                  onApply({
                    ...filters,
                    surfaces: toggleValue(filters.surfaces, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      {showProfileFilters ? (
        <FilterSection title={copy.core} activeCount={filters.cores.length}>
          <div className="flex flex-wrap gap-2">
            {coreOptions.map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                active={filters.cores.includes(option.value)}
                disabled={!profileInventory.cores.has(option.value)}
                onClick={() =>
                  onApply({
                    ...filters,
                    cores: toggleValue(filters.cores, option.value),
                  })
                }
              />
            ))}
          </div>
        </FilterSection>
      ) : null}

      <FilterSection title={copy.deals} activeCount={filters.dealsOnly ? 1 : 0}>
        <label className="flex items-center gap-2 text-sm text-zinc-900">
          <input
            type="checkbox"
            checked={filters.dealsOnly === true}
            onChange={() =>
              onApply({
                ...filters,
                dealsOnly: !filters.dealsOnly,
              })
            }
            className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
          />
          {copy.deals}
        </label>
      </FilterSection>

      <FilterSection title={copy.price} activeCount={activePricePreset ? 1 : 0}>
        <div className="space-y-2">
          {pricePresets.map((preset) => (
            <label key={preset.label} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="price"
                checked={activePricePreset === preset.label}
                onChange={() =>
                  onApply({
                    ...filters,
                    minPrice: preset.min,
                    maxPrice: preset.max,
                  })
                }
                className="border-zinc-300 text-emerald-600 focus:ring-emerald-500"
              />
              {preset.label}
            </label>
          ))}
        </div>
      </FilterSection>
      </div>

      {showProfileFilters ? (
        <Link
          href="/pickleball/compare"
          className="mt-4 block rounded-lg border border-zinc-200 px-3 py-2 text-center text-sm font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700 lg:mt-0"
        >
          {copy.compareLink}
        </Link>
      ) : null}

      <CatalogSharePanel
        filters={filters}
        resultCount={resultCount}
        siteMarket={siteMarket}
      />
    </aside>
  );
}

function FilterSection({
  title,
  children,
  defaultOpen = false,
  activeCount = 0,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  activeCount?: number;
}) {
  const [open, setOpen] = useState(defaultOpen || activeCount > 0);

  useEffect(() => {
    if (activeCount > 0) {
      setOpen(true);
    }
  }, [activeCount]);

  return (
    <div className="lg:space-y-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 py-3 text-left lg:pointer-events-none lg:cursor-default lg:py-0"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            {title}
          </span>
          {activeCount > 0 ? (
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 lg:hidden">
              {activeCount}
            </span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform lg:hidden ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      <div className={`pb-1 lg:mt-2 lg:block ${open ? "block" : "hidden lg:block"}`}>
        {children}
      </div>
    </div>
  );
}

function FilterChip({
  label,
  active,
  disabled = false,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "bg-emerald-600 text-white"
          : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      }`}
    >
      {label}
    </button>
  );
}
