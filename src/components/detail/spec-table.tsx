import { formatShape } from "@/lib/format";
import {
  buildPaddleProfile,
  formatSpecValueJa,
  JP_SPEC_LABELS,
} from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";
import type { Gear } from "@/types/gear";

const SPEC_LABELS: Record<string, string> = {
  thickness_mm: "Core Thickness",
  shape: "Shape",
  weight_avg_oz: "Avg. Weight",
  raw_carbon: "Raw Carbon",
  surface: "Surface",
  core: "Core Material",
};

const JP_VISIBLE_SPEC_KEYS = new Set([
  "thickness_mm",
  "shape",
  "weight_avg_oz",
  "raw_carbon",
  "surface",
  "core",
  "play_style",
  "generation",
]);

const HIDDEN_SPEC_KEYS = new Set([
  "shopify_handle",
  "shopify_product_id",
  "shopify_variant_id",
  "face_material",
  "description",
  "description_ja",
  "product_description",
]);

interface SpecTableProps {
  brand: string;
  model: string;
  specs: Gear["specs"];
  siteMarket?: SiteMarket;
}

export function SpecTable({
  brand,
  model,
  specs,
  siteMarket = "intl",
}: SpecTableProps) {
  const isJapanSite = siteMarket === "jp";
  const profile = isJapanSite ? buildPaddleProfile({ brand, model, specs }) : null;

  const entries = Object.entries(specs).filter(
    ([key, value]) =>
      !HIDDEN_SPEC_KEYS.has(key) &&
      value !== null &&
      value !== undefined &&
      value !== "" &&
      (!isJapanSite || JP_VISIBLE_SPEC_KEYS.has(key)),
  );

  if (isJapanSite && profile?.playStyleLabel) {
    entries.push(["play_style", profile.playStyle]);
  }
  if (isJapanSite && profile?.generation) {
    entries.push(["generation", profile.generation]);
  }

  if (entries.length === 0) {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          {isJapanSite ? "スペック" : "Specifications"}
        </h2>
      </div>
      <dl className="divide-y divide-zinc-100">
        {entries.map(([key, value]) => (
          <div
            key={key}
            className="grid grid-cols-2 gap-4 px-4 py-3 text-sm sm:grid-cols-[180px_1fr]"
          >
            <dt className="font-medium text-zinc-500">
              {isJapanSite
                ? (JP_SPEC_LABELS[key] ?? key.replace(/_/g, " "))
                : (SPEC_LABELS[key] ?? key.replace(/_/g, " "))}
            </dt>
            <dd className="font-medium text-zinc-900">
              {isJapanSite
                ? formatSpecValueJa(key, value)
                : formatSpecValue(key, value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function formatSpecValue(key: string, value: unknown): string {
  if (key === "shape") return formatShape(String(value));
  if (key === "raw_carbon") return value ? "Yes" : "No";
  if (key === "thickness_mm") return `${value}mm`;
  if (key === "weight_avg_oz") return `${value} oz`;
  if (key === "surface" || key === "core") {
    return String(value).replace(/_/g, " ");
  }
  return String(value);
}
