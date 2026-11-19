import type { MasterGearRecord } from "@/lib/matching/matcher";

/** Brand phrases that match Amazon listing titles better than gears.brand alone. */
const US_AMAZON_BRAND_PHRASES: Record<string, string> = {
  Honolulu: "Honolulu Pickleball",
  "Bread & Butter": "Bread and Butter",
};

/** Strip noise from model names before building search queries. */
function normalizeModelForAmazonSearch(model: string): string {
  return model
    .replace(/pickleball paddle/gi, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+-\s+(?:standard|complete set|preorder).*$/gi, " ")
    .replace(/\s+-\s+blemished\b/gi, " ")
    .replace(/\bblemish(ed)?\b/gi, " ")
    .replace(/\bwarranty paddle\b/gi, " ")
    .replace(/\bdual-signature\b/gi, " ")
    .replace(/&/g, " and ")
    .replace(/\bsword\s+and\s+shield\b/gi, "Sword Shield")
    .replace(/\s+/g, " ")
    .trim();
}

function brandPhraseForAmazonSearch(brand: string): string {
  return US_AMAZON_BRAND_PHRASES[brand] ?? brand;
}

/** Human-readable query for Amazon.com /s?k= (no raw "&" — breaks query strings). */
export function buildUsAmazonSearchKeyword(gear: MasterGearRecord): string {
  const modelCore = normalizeModelForAmazonSearch(gear.model);
  const brand = brandPhraseForAmazonSearch(gear.brand);
  return `${brand} ${modelCore} pickleball paddle`.replace(/\s+/g, " ").trim();
}

export function sanitizeAmazonSearchKeyword(keyword: string): string {
  return keyword.replace(/&/g, " and ").replace(/\s+/g, " ").trim();
}

/** Alternate queries when the primary Amazon search misses (helper UI, ops). */
export function buildUsAmazonSearchKeywordVariants(
  gear: MasterGearRecord,
): string[] {
  const modelCore = normalizeModelForAmazonSearch(gear.model);
  const brand = brandPhraseForAmazonSearch(gear.brand);
  const primary = buildUsAmazonSearchKeyword(gear);
  const seen = new Set<string>();
  const variants: string[] = [];

  const push = (value: string) => {
    const q = sanitizeAmazonSearchKeyword(value);
    if (!q || seen.has(q.toLowerCase())) return;
    seen.add(q.toLowerCase());
    variants.push(q);
  };

  push(primary);
  push(`${brand} ${modelCore}`);
  const tokens = modelCore.split(/\s+/).filter(Boolean);
  if (tokens.length > 4) {
    push(`${brand} ${tokens.slice(0, 4).join(" ")} pickleball paddle`);
  }
  if (tokens.length > 2) {
    push(`${brand} ${tokens.slice(0, 2).join(" ")} paddle`);
  }

  return variants;
}
