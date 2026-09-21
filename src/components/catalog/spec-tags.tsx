import { formatShape, formatShapeJa } from "@/lib/format";
import { getProfileTagLabels } from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";
import type { Gear } from "@/types/gear";

interface SpecTagsProps {
  brand: string;
  model: string;
  specs: Gear["specs"];
  siteMarket?: SiteMarket;
  profileTags?: string[];
}

export function SpecTags({
  brand,
  model,
  specs,
  siteMarket = "intl",
  profileTags,
}: SpecTagsProps) {
  const tags: string[] = [];
  const isJapanSite = siteMarket === "jp";

  if (specs.thickness_mm) tags.push(`${specs.thickness_mm}mm`);
  if (specs.shape) {
    tags.push(isJapanSite ? formatShapeJa(String(specs.shape)) : formatShape(String(specs.shape)));
  }
  if (specs.raw_carbon === true) {
    tags.push(isJapanSite ? "ローカーボン" : "Raw Carbon");
  }
  if (specs.weight_avg_oz) {
    tags.push(
      isJapanSite
        ? `${specs.weight_avg_oz} オンス`
        : `${specs.weight_avg_oz} oz`,
    );
  }

  if (isJapanSite) {
    const extraTags =
      profileTags ?? getProfileTagLabels({ brand, model, specs });
    for (const tag of extraTags) {
      if (!tags.includes(tag)) tags.push(tag);
    }
  }

  if (tags.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}
