import Link from "next/link";
import type { Gear } from "@/types/gear";

interface GearCardProps {
  gear: Pick<Gear, "slug" | "brand" | "model" | "image_url" | "specs">;
  sportSlug: string;
  lowestPrice?: number | null;
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(price);
}

export function GearCard({ gear, sportSlug, lowestPrice }: GearCardProps) {
  return (
    <Link
      href={`/${sportSlug}/gear/${gear.slug}`}
      className="rounded-lg border border-zinc-200 bg-white p-4 transition-shadow hover:shadow-md"
    >
      <div className="mb-3 flex aspect-square items-center justify-center rounded-md bg-zinc-100 text-xs text-zinc-400">
        {gear.brand}
      </div>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {gear.brand}
      </p>
      <h3 className="mt-1 font-medium text-zinc-900">{gear.model}</h3>
      {gear.specs.core && (
        <p className="mt-1 text-xs text-zinc-500">{gear.specs.core as string}</p>
      )}
      {lowestPrice != null && (
        <p className="mt-3 text-sm font-semibold text-emerald-700">
          from {formatPrice(lowestPrice)}
        </p>
      )}
    </Link>
  );
}
