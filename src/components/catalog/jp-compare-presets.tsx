import Link from "next/link";
import {
  buildCompareHref,
  type JpComparePreset,
} from "@/lib/seo/jp-compare-presets";
import { TAP_LINK } from "@/lib/ui/touch-classes";

interface JpComparePresetsProps {
  presets: JpComparePreset[];
}

export function JpComparePresets({ presets }: JpComparePresetsProps) {
  if (presets.length === 0) return null;

  return (
    <section
      className="mb-8 rounded-xl border border-emerald-100 bg-emerald-50/60 px-5 py-5"
      aria-labelledby="jp-compare-presets-heading"
    >
      <h2
        id="jp-compare-presets-heading"
        className="text-base font-semibold text-zinc-900"
      >
        迷ったら比較から
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        購入前に2本並べて楽天・Amazonの最安を確認できます。URLをシェアしても流入計測されます。
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {presets.map((preset) => (
          <li key={preset.label}>
            <Link
              href={buildCompareHref(preset.slugs)}
              className={`${TAP_LINK} inline-flex rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-sm font-medium text-emerald-900 hover:border-emerald-300 hover:bg-emerald-50`}
            >
              {preset.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}