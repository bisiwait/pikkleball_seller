"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  buildFilterSearchParams,
  brandHasInventory,
  filtersAreActive,
  PRICE_PRESETS,
  SHAPE_OPTIONS,
  THICKNESS_OPTIONS,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { formatShape } from "@/lib/format";

interface CatalogFiltersProps {
  filters: CatalogFilters;
  availableBrands: string[];
  brandsWithInventory: Set<string>;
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

export function CatalogFiltersPanel({
  filters,
  availableBrands,
  brandsWithInventory,
  pricePresets = PRICE_PRESETS,
}: CatalogFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function apply(next: CatalogFilters) {
    const params = buildFilterSearchParams(next);
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/pickleball?${query}` : "/pickleball");
    });
  }

  function clearAll() {
    apply({
      brands: [],
      thickness: [],
      shapes: [],
    });
  }

  const activePricePreset = pricePresets.find(
    (preset) =>
      preset.min === filters.minPrice && preset.max === filters.maxPrice,
  )?.label;

  return (
    <aside
      className={`space-y-6 rounded-xl border border-zinc-200 bg-white p-5 ${isPending ? "opacity-60" : ""}`}
    >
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
                  apply({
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

      <FilterSection title="コア厚">
        <div className="flex flex-wrap gap-2">
          {THICKNESS_OPTIONS.map((value) => (
            <FilterChip
              key={value}
              label={`${value}mm`}
              active={filters.thickness.includes(value)}
              onClick={() =>
                apply({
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
              label={formatShape(shape)}
              active={filters.shapes.includes(shape)}
              onClick={() =>
                apply({
                  ...filters,
                  shapes: toggleValue(filters.shapes, shape),
                })
              }
            />
          ))}
        </div>
      </FilterSection>

      <FilterSection title="実質価格帯">
        <div className="space-y-2">
          {pricePresets.map((preset) => (
            <label key={preset.label} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="price"
                checked={activePricePreset === preset.label}
                onChange={() =>
                  apply({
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
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? "bg-emerald-600 text-white"
          : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
      }`}
    >
      {label}
    </button>
  );
}
