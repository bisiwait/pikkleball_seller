/** High-intent compare URLs for jp.pbprice.com (slugs must exist in gear master). */
export interface JpComparePreset {
  label: string;
  slugs: [string, string];
}

export const JP_COMPARE_PRESETS: JpComparePreset[] = [
  {
    label: "JOOLA 人気2本",
    slugs: ["joola-perseus-pro-iv-16mm", "joola-hyperion-3s-16mm"],
  },
  {
    label: "JOOLA vs Selkirk",
    slugs: ["joola-perseus-pro-iv-16mm", "selkirk-luxx-control-air-invikta"],
  },
  {
    label: "Six Zero 人気2本",
    slugs: ["six-zero-double-black-diamond-16mm", "six-zero-ruby-16mm"],
  },
  {
    label: "CRBN 14mm vs 16mm",
    slugs: ["crbn-1x-power-series-14mm", "crbn-2x-power-series-16mm"],
  },
];

export function buildCompareHref(slugs: string[]): string {
  return `/pickleball/compare?slugs=${encodeURIComponent(slugs.join(","))}&utm_source=gearcompare&utm_medium=site&utm_campaign=compare_preset`;
}