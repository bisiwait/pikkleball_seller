import type { MasterGearRecord } from "../../../src/lib/matching/matcher";
import {
  buildUsAmazonSearchKeyword,
  sanitizeAmazonSearchKeyword,
} from "../../../src/lib/market/amazon-us-search-keyword";
import {
  pickBestListingMatch,
  sleep,
} from "../jp-price-sync/gear-search";

const US_BRAND_SEARCH_ALIASES: Record<string, string[]> = {
  "Six Zero": ["Six Zero", "SixZero", "6.0"],
  "Vatic Pro": ["Vatic Pro", "Vatic"],
  Honolulu: ["Honolulu Pickleball", "Honolulu", "808 Pickleball"],
  "Bread & Butter": ["Bread and Butter", "Bread Butter", "B&B Pickleball"],
  "11SIX24": ["11SIX24", "11six24"],
  Friday: ["Friday Pickleball", "Friday"],
  JOOLA: ["JOOLA", "Joola"],
  Selkirk: ["Selkirk"],
  CRBN: ["CRBN"],
  Paddletek: ["Paddletek"],
  Gearbox: ["Gearbox"],
  Franklin: ["Franklin"],
  Diadem: ["Diadem"],
  Head: ["Head"],
  Wilson: ["Wilson"],
};

function modelCoreFromGear(gear: MasterGearRecord): string {
  return gear.model
    .replace(/pickleball paddle/gi, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+-\s+(?:standard|complete set|preorder).*$/gi, " ")
    .replace(/\s+-\s+blemished\b/gi, " ")
    .replace(/\bblemish(ed)?\b/gi, " ")
    .replace(/&/g, " and ")
    .replace(/\s+/g, " ")
    .trim();
}

/** PA-API search queries for Amazon.com (English). */
export function buildUsSearchKeywords(gear: MasterGearRecord): string[] {
  const keywords: string[] = [];
  const seen = new Set<string>();
  const modelCore = modelCoreFromGear(gear);
  const brandTerms = US_BRAND_SEARCH_ALIASES[gear.brand] ?? [gear.brand];

  const push = (keyword: string) => {
    const normalized = sanitizeAmazonSearchKeyword(keyword);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    keywords.push(normalized);
  };

  push(buildUsAmazonSearchKeyword(gear));
  push(`${gear.brand} ${modelCore} pickleball paddle`);

  for (const brandTerm of brandTerms.slice(0, 3)) {
    if (brandTerm === gear.brand) continue;
    push(`${brandTerm} ${modelCore} pickleball paddle`);
  }

  return keywords;
}

export { pickBestListingMatch as pickBestUsListingMatch, sleep };
