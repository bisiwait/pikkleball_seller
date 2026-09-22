"use client";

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

  return (
    <aside className="space-y-6 rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900">{copy.title}</h2>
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

      {showProfileFilters ? (
        <FilterSection title={copy.keyword}>
          <input
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder={copy.keywordPlaceholder}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <p className="mt-2 text-xs text-zinc-400">{copy.keywordHint}</p>
        </FilterSection>
      ) : null}

      <FilterSection title={copy.brand}>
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
        <FilterSection title={copy.playStyle}>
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
        <FilterSection title={copy.generation}>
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

      <FilterSection title={copy.thickness}>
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

      <FilterSection title={copy.shape}>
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
        <FilterSection title={copy.surface}>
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
        <FilterSection title={copy.core}>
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

      <FilterSection title={copy.deals}>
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

      <FilterSection title={copy.price}>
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

      {showProfileFilters ? (
        <Link
          href="/pickleball/compare"
          className="block rounded-lg border border-zinc-200 px-3 py-2 text-center text-sm font-medium text-zinc-700 hover:border-emerald-300 hover:text-emerald-700"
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
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h3>
      {children}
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
