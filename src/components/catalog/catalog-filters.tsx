"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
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
import { TAP, TAP_CHIP, TAP_ROW } from "@/lib/ui/touch-classes";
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
  /** Mobile bottom sheet: sections stay collapsed until opened manually. */
  sheetMode?: boolean;
  hideSharePanel?: boolean;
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
    brand: "ブランド",
    playStyle: "プレースタイル",
    generation: "世代",
    thickness: "コア厚",
    shape: "形状",
    surface: "フェイス素材",
    core: "コア素材",
    price: "実質価格帯",
    deals: "クーポン・セールのみ",
  },
  intl: {
    title: "Filters",
    clear: "Clear",
    brand: "Brand",
    playStyle: "Play Style",
    generation: "Generation",
    thickness: "Core Thickness",
    shape: "Shape",
    surface: "Face Material",
    core: "Core Material",
    price: "Price Range",
    deals: "Coupons & deals only",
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
  siteMarket = "intl",
  showProfileFilters = true,
  resultCount = 0,
  onApply,
  sheetMode = false,
  hideSharePanel = false,
  pricePresets = PRICE_PRESETS,
}: CatalogFiltersProps) {
  const copy = FILTER_COPY[siteMarket];
  const playStyleOptions = getPlayStyleOptions(siteMarket);
  const generationOptions = getGenerationOptions(siteMarket);
  const surfaceOptions = getSurfaceFilterOptions(siteMarket);
  const coreOptions = getCoreFilterOptions(siteMarket);

  function clearAll() {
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
    <aside
      className={
        sheetMode
          ? "space-y-4"
          : "rounded-xl border border-zinc-200 bg-white p-4 lg:space-y-6 lg:p-5"
      }
    >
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
            className={`${TAP} rounded-md px-2 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 active:bg-zinc-200`}
          >
            {copy.clear}
          </button>
        )}
      </div>

      <div className="divide-y divide-zinc-100 lg:space-y-6 lg:divide-y-0">
      <FilterSection
        title={copy.brand}
        activeCount={filters.brands.length}
        sheetMode={sheetMode}
      >
        <div className="space-y-2">
          {availableBrands.map((brand) => {
            const hasInventory = brandHasInventory(brand, brandsWithInventory);
            const isChecked = filters.brands.some(
              (selected) => selected.toLowerCase() === brand.toLowerCase(),
            );

            return (
              <label
                key={brand}
                className={`${TAP_ROW} flex min-h-10 items-center gap-2 rounded-lg px-2 py-1.5 text-sm active:bg-zinc-50 ${
                  hasInventory ? "text-zinc-900" : "text-zinc-400"
                } ${isChecked ? "bg-emerald-50/80" : ""}`}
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
                  className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
          sheetMode={sheetMode}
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
          sheetMode={sheetMode}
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

      <FilterSection
        title={copy.thickness}
        activeCount={filters.thickness.length}
        sheetMode={sheetMode}
      >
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

      <FilterSection
        title={copy.shape}
        activeCount={filters.shapes.length}
        sheetMode={sheetMode}
      >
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
        <FilterSection
          title={copy.surface}
          activeCount={filters.surfaces.length}
          sheetMode={sheetMode}
        >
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
        <FilterSection
          title={copy.core}
          activeCount={filters.cores.length}
          sheetMode={sheetMode}
        >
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

      <FilterSection
        title={copy.deals}
        activeCount={filters.dealsOnly ? 1 : 0}
        sheetMode={sheetMode}
      >
        <label
          className={`${TAP_ROW} flex min-h-10 items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-zinc-900 active:bg-zinc-50 ${
            filters.dealsOnly ? "bg-emerald-50/80" : ""
          }`}
        >
          <input
            type="checkbox"
            checked={filters.dealsOnly === true}
            onChange={() =>
              onApply({
                ...filters,
                dealsOnly: !filters.dealsOnly,
              })
            }
            className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
          />
          {copy.deals}
        </label>
      </FilterSection>

      <FilterSection
        title={copy.price}
        activeCount={activePricePreset ? 1 : 0}
        sheetMode={sheetMode}
      >
        <div className="space-y-2">
          {pricePresets.map((preset) => (
            <label
              key={preset.label}
              className={`${TAP_ROW} flex min-h-10 items-center gap-2 rounded-lg px-2 py-1.5 text-sm active:bg-zinc-50 ${
                activePricePreset === preset.label ? "bg-emerald-50/80" : ""
              }`}
            >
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
                className="h-4 w-4 border-zinc-300 text-emerald-600 focus:ring-emerald-500"
              />
              {preset.label}
            </label>
          ))}
        </div>
      </FilterSection>
      </div>

      {!hideSharePanel ? (
        <CatalogSharePanel
          filters={filters}
          resultCount={resultCount}
          siteMarket={siteMarket}
        />
      ) : null}
    </aside>
  );
}

function FilterSection({
  title,
  children,
  defaultOpen = false,
  activeCount = 0,
  sheetMode = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  activeCount?: number;
  sheetMode?: boolean;
}) {
  const [open, setOpen] = useState(
    sheetMode ? false : defaultOpen || activeCount > 0,
  );

  useEffect(() => {
    if (sheetMode) return;
    if (activeCount > 0) {
      setOpen(true);
    }
  }, [activeCount, sheetMode]);

  return (
    <div className="lg:space-y-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`${TAP_ROW} flex w-full items-center justify-between gap-2 py-3 text-left active:bg-zinc-50 ${
          sheetMode ? "" : "lg:pointer-events-none lg:cursor-default lg:py-0 lg:active:bg-transparent"
        }`}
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
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
            sheetMode ? "" : "lg:hidden"
          } ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div
        className={`pb-1 ${sheetMode ? (open ? "block" : "hidden") : `lg:mt-2 lg:block ${open ? "block" : "hidden lg:block"}`}`}
      >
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
      className={`${TAP_CHIP} disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? "bg-emerald-600 text-white ring-2 ring-emerald-300/60 active:bg-emerald-700"
          : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 active:bg-zinc-300"
      }`}
    >
      {label}
    </button>
  );
}
