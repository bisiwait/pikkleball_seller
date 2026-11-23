import { formatPrice, formatShapeJa } from "@/lib/format";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";

const ROWS = [
  { key: "playStyle", label: "プレースタイル" },
  { key: "generation", label: "世代" },
  { key: "thickness", label: "コア厚" },
  { key: "shape", label: "形状" },
  { key: "surface", label: "フェイス素材" },
  { key: "core", label: "コア素材" },
  { key: "price", label: "最安価格" },
] as const;

function cell(
  key: (typeof ROWS)[number]["key"],
  entry: CatalogGearIndexEntry,
): string {
  const { gear, offer } = entry;
  const profile = buildPaddleProfile(
    { brand: gear.brand, model: gear.model, specs: gear.specs },
    "jp",
  );

  switch (key) {
    case "playStyle":
      return profile.playStyleLabel ?? "—";
    case "generation":
      return profile.generation ?? "—";
    case "thickness":
      return profile.thicknessLabel ?? "—";
    case "shape":
      return (
        profile.shapeLabel ??
        (gear.specs?.shape ? formatShapeJa(String(gear.specs.shape)) : "—")
      );
    case "surface":
      return profile.surfaceLabel ?? "—";
    case "core":
      return profile.coreLabel ?? "—";
    case "price": {
      const low = getMarketLowestOffer(gear, "JP", "jp");
      if (!hasShareableJpPrice(low) || !low) return "—";
      return formatPrice(low.effectivePrice, low.currency);
    }
    default:
      return "—";
  }
}

interface VsSpecTableProps {
  left: CatalogGearIndexEntry;
  right: CatalogGearIndexEntry;
}

export function VsSpecTable({ left, right }: VsSpecTableProps) {
  const nameL = japanFacingName(left.gear.brand, left.gear.model);
  const nameR = japanFacingName(right.gear.brand, right.gear.model);

  return (
    <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50">
            <th className="px-4 py-3 font-semibold text-zinc-600">項目</th>
            <th className="px-4 py-3 font-semibold text-zinc-900">{nameL}</th>
            <th className="px-4 py-3 font-semibold text-zinc-900">{nameR}</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.key} className="border-b border-zinc-100 last:border-0">
              <th className="px-4 py-3 font-medium text-zinc-500">{row.label}</th>
              <td className="px-4 py-3 text-zinc-800">{cell(row.key, left)}</td>
              <td className="px-4 py-3 text-zinc-800">{cell(row.key, right)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}