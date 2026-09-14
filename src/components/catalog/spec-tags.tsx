import { formatShape } from "@/lib/format";
import type { Gear } from "@/types/gear";

interface SpecTagsProps {
  specs: Gear["specs"];
}

export function SpecTags({ specs }: SpecTagsProps) {
  const tags: string[] = [];

  if (specs.thickness_mm) tags.push(`${specs.thickness_mm}mm`);
  if (specs.shape) tags.push(formatShape(String(specs.shape)));
  if (specs.raw_carbon === true) tags.push("Raw Carbon");
  if (specs.weight_avg_oz) tags.push(`${specs.weight_avg_oz} oz`);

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
