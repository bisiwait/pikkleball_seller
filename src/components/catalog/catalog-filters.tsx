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
  CORE_FILTER_OPTIONS,
  GENERATION_OPTIONS,
  PLAY_STYLE_OPTIONS,
  SURFACE_FILTER_OPTIONS,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import { formatShape, formatShapeJa } from "@/lib/format";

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
  showProfileFilters?: boolean;
  onApply: (filters: CatalogFilters) => void;
  pricePresets?: readonly {
    label: string;
    min: number | undefined;
    max: number | undefined;
  }[];
}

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
};

export function CatalogFiltersPanel({
  filters,
  availableBrands,
  brandsWithInventory,
  profileInventory,
  showProfileFilters = false,
  onApply,
  pricePresets = PRICE_PRESETS,
}: CatalogFiltersProps) {
  const [queryInput, setQueryInput] = useState(filters.query);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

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
        <h2 className="text-sm font-semibold text-zinc-900">絞り込み</h2>
        {filtersAreActive(filters) && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-zinc-500 hover:text-zinc-900"
          >
            クリア
          </button>
        )}
      </div>

      {showProfileFilters ? (
        <FilterSection title="キーワード">
          <input
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            placeholder="例: Hyperion 攻撃型 カーボン"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          <p className="mt-2 text-xs text-zinc-400">入力後すぐに絞り込みます</p>
        </FilterSection>
      ) : null}

      <FilterSection title="ブランド">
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
        <FilterSection title="プレースタイル">
          <div className="flex flex-wrap gap-2">
            {PLAY_STYLE_OPTIONS.map((option) => (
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
        <FilterSection title="世代">
          <div className="flex flex-wrap gap-2">
            {GENERATION_OPTIONS.map((option) => (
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

      <FilterSection title="コア厚">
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

      <FilterSection title="形状">
        <div className="flex flex-wrap gap-2">
          {SHAPE_OPTIONS.map((shape) => (
            <FilterChip
              key={shape}
              label={showProfileFilters ? formatShapeJa(shape) : formatShape(shape)}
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
        <FilterSection title="フェイス素材">
          <div className="flex flex-wrap gap-2">
            {SURFACE_FILTER_OPTIONS.map((option) => (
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
        <FilterSection title="コア素材">
          <div className="flex flex-wrap gap-2">
            {CORE_FILTER_OPTIONS.map((option) => (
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

      <FilterSection title="実質価格帯">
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
          パドル比較ページへ
        </Link>
      ) : null}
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
