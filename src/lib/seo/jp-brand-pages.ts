/** Indexable Japanese landing pages for brands shoppers search by name. */
export const JP_BRAND_PAGES = [
  {
    slug: "joola",
    brand: "JOOLA",
    ja: "ヨーラ",
    models: "ハイパーイオン、ペルセウス、アガシ、スコーピアス",
  },
  {
    slug: "selkirk",
    brand: "Selkirk",
    ja: "セルカーク",
    models: "SLK、ラボ",
  },
  {
    slug: "six-zero",
    brand: "Six Zero",
    ja: "シックスゼロ",
    models: "コーラル、ルビー、サファイア、ブラックダイヤモンド",
  },
  {
    slug: "diadem",
    brand: "Diadem",
    ja: "ダイアデム",
    models: "エッジ、ウォーリアー、アイコン",
  },
  {
    slug: "head",
    brand: "Head",
    ja: "ヘッド",
    models: "エクストリーム、ラジカル",
  },
  {
    slug: "wilson",
    brand: "Wilson",
    ja: "ウィルソン",
    models: "ヴェスパー",
  },
  {
    slug: "paddletek",
    brand: "Paddletek",
    ja: "パドルテック",
    models: "バンタム、フェニックス、テンペスト",
  },
  {
    slug: "gearbox",
    brand: "Gearbox",
    ja: "ギアボックス",
    models: "GBX",
  },
] as const;

export type JpBrandPage = (typeof JP_BRAND_PAGES)[number];

export function findJpBrandPage(slug: string): JpBrandPage | undefined {
  return JP_BRAND_PAGES.find((page) => page.slug === slug);
}

export function findJpBrandPageByName(brand: string): JpBrandPage | undefined {
  return JP_BRAND_PAGES.find((page) => brandNameMatches(brand, page.brand));
}

export function brandNameMatches(gearBrand: string, target: string): boolean {
  return gearBrand.trim().toLowerCase() === target.trim().toLowerCase();
}
