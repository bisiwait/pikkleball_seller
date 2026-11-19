/**
 * External retailer product ↔ gear master entity resolution.
 */

export interface ExternalProductInput {
  title: string;
  brand?: string;
  price: number;
  url: string;
  inStock?: boolean;
  currency?: string;
}

export interface MasterGearRecord {
  id: string;
  brand: string;
  model: string;
  slug: string;
  specs: Record<string, unknown> | null;
}

export type MatchTier = "auto" | "candidate" | "unmatched";

export interface GearMatchResult {
  gear: MasterGearRecord | null;
  score: number;
  tier: MatchTier;
  brandMatched: boolean;
  thicknessMatched: boolean;
  normalizedExternalTitle: string;
  normalizedModel: string;
  extractedThicknessMm: number | null;
  extractedBrand: string | null;
}

const AUTO_MATCH_THRESHOLD = 0.8;
const CANDIDATE_THRESHOLD = 0.6;

const NOISE_PATTERNS: RegExp[] = [
  /\b\d+(?:\.\d+)?\s*mm\b/gi,
  /\bpickleball\s*paddle\b/gi,
  /\bpickleball\b/gi,
  /\bpaddle\b/gi,
  /\busapa\s*approved\b/gi,
  /\bapproved\b/gi,
  /\braw\s+carbon\b/gi,
  /\bcarbon\s+fiber\b/gi,
  /\bt700\b/gi,
  /\bgen(?:eration)?\s*[234]\b/gi,
  /\b20(?:24|25|26)\b/gi,
  /\bnew\b/gi,
  /\bofficial\b/gi,
  /\bedition\b/gi,
  /\blimited\b/gi,
  /\bseries\b/gi,
  /\bwith\s+cover\b/gi,
  /\bincludes\s+paddle\s+cover\b/gi,
  /\bpre[- ]?order\b/gi,
  /\brainbow\b/gi,
  /\bsummer\b/gi,
  /\basia\b/gi,
  /\b(black|white|blue|red|purple|pink|green|gold|silver|orange|yellow|violet|ultraviolet|infrared|electric)\b/gi,
];

const BRAND_ALIASES: Record<string, string> = {
  sixzero: "Six Zero",
  "six zero": "Six Zero",
  "6.0": "Six Zero",
  シックスゼロ: "Six Zero",
  "bread&butter": "Bread & Butter",
  "b&b": "Bread & Butter",
  "bread and butter": "Bread & Butter",
  "bread & butter": "Bread & Butter",
  "bread butter": "Bread & Butter",
  bnb: "Bread & Butter",
  ブレッドアンドバター: "Bread & Butter",
  "ブレッド＆バター": "Bread & Butter",
  vaticpro: "Vatic Pro",
  "vatic pro": "Vatic Pro",
  vatic: "Vatic Pro",
  バティックプロ: "Vatic Pro",
  バティック: "Vatic Pro",
  "honolulu pickleball company": "Honolulu",
  "honolulu pickleball co.": "Honolulu",
  "honolulu pickleball co": "Honolulu",
  "honolulu pickleball": "Honolulu",
  honolulu: "Honolulu",
  hpc: "Honolulu",
  "808 pickle": "Honolulu",
  ホノルル: "Honolulu",
  "11six24": "11SIX24",
  "11 six 24": "11SIX24",
  11624: "11SIX24",
  joola: "JOOLA",
  ヨーラ: "JOOLA",
  ユーラ: "JOOLA",
  selkirk: "Selkirk",
  セルカーク: "Selkirk",
  crbn: "CRBN",
  paddletek: "Paddletek",
  パドルテック: "Paddletek",
  gearbox: "Gearbox",
  ギアボックス: "Gearbox",
  diadem: "Diadem",
  ダイアデム: "Diadem",
  franklin: "Franklin",
  フランクリン: "Franklin",
  head: "Head",
  ヘッド: "Head",
  wilson: "Wilson",
  ウィルソン: "Wilson",
  friday: "Friday",
  "friday pickleball": "Friday",
  フライデー: "Friday",
};

const MODEL_ALIASES: Record<string, string> = {
  dbd: "double black diamond",
  "double black diamond control": "double black diamond",
  "black diamond power": "black diamond power",
  "prism flash": "prism flash",
  "prism v7": "prism v7",
  prism: "prism",
  "h 14 pro": "h14 pro",
  "h-14 pro": "h14 pro",
  h14: "h14",
  "h 12": "h12",
  h12: "h12",
  "the artisan": "artisan",
  "the original": "original",
  "2x power series": "2x power",
  "1x power series": "1x power",
  "hyperion 3s": "hyperion 3s",
  "perseus pro iv": "perseus pro iv",
  "luxx control air invikta": "luxx invikta",
  "bantam tko c": "bantam tko",
  "tempest wave pro c": "tempest wave pro",
  "pro ultimate elongated": "pro ultimate",
  "cx14e ultimate power": "cx14e",
  "c45 dynasty": "c45 dynasty",
  "c12 signature": "c12 signature",
  "radical pro": "radical pro",
  "extreme tour": "extreme tour",
  "vesper control": "vesper control",
  "vesper power": "vesper power",
  "alpha hybrid": "alpha hybrid",
  "alpha power": "alpha power",
  "warrior edge": "warrior edge",
  "sword shield j2nfk": "j2nfk",
  j2nfk: "j2nfk",
  j6cr: "j6cr",
};

const VARIANT_TOKENS = [
  "pro",
  "control",
  "power",
  "elongated",
  "widebody",
  "lightweight",
  "infinity",
  "max",
] as const;

const KATAKANA_VARIANT_TOKENS: Record<(typeof VARIANT_TOKENS)[number], string[]> = {
  pro: ["プロ"],
  control: ["コントロール"],
  power: ["パワー"],
  elongated: ["イロンゲイテッド", "エロンゲーテッド"],
  widebody: ["ワイドボディ", "ワイドボディー"],
  lightweight: ["ライトウェイト", "軽量"],
  infinity: ["インフィニティ", "∞"],
  max: ["マックス"],
};

/** 「プロ仕様」is marketing copy, not the Pro model. */
function textHasKatakanaVariant(text: string, hint: string): boolean {
  if (hint === "プロ") return /プロ(?!仕様)/.test(text);
  return text.includes(hint);
}

function extractVariantTokens(text: string): Set<string> {
  const lower = stripDiacritics(text).toLowerCase();
  const found = new Set<string>();
  for (const token of VARIANT_TOKENS) {
    if (new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower)) {
      found.add(token);
    }
    if ((KATAKANA_VARIANT_TOKENS[token] ?? []).some((hint) => textHasKatakanaVariant(text, hint))) {
      found.add(token);
    }
  }
  return found;
}

/** Reject matches when one side says "Pro" (etc.) and the other does not. */
export function variantTokensCompatible(
  externalTitle: string,
  gearModel: string,
): boolean {
  const externalTokens = extractVariantTokens(externalTitle);
  const gearTokens = extractVariantTokens(gearModel);

  for (const token of VARIANT_TOKENS) {
    if (externalTokens.has(token) !== gearTokens.has(token)) {
      return false;
    }
  }

  return true;
}

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function stripDiacritics(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

export function normalizeBrandName(raw: string): string {
  const key = collapseWhitespace(stripDiacritics(raw)).toLowerCase();
  return BRAND_ALIASES[key] ?? collapseWhitespace(raw);
}

export function normalizeComparisonText(raw: string): string {
  let text = stripDiacritics(raw).toLowerCase();
  text = text.replace(/[\u3040-\u30ff\u3400-\u9fff]/g, " ");
  for (const pattern of NOISE_PATTERNS) {
    text = text.replace(pattern, " ");
  }
  text = text.replace(/[^a-z0-9+\s&/-]/g, " ");
  for (const [alias, canonical] of Object.entries(MODEL_ALIASES)) {
    text = text.replace(new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), canonical);
  }
  for (const [alias, canonical] of Object.entries(BRAND_ALIASES)) {
    text = text.replace(
      new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"),
      canonical.toLowerCase(),
    );
  }
  return collapseWhitespace(text);
}

export function extractThicknessMm(text: string): number | null {
  const explicit = text.match(/(\d+(?:\.\d+)?)\s*(?:mm|ミリ)\b/i);
  if (explicit) {
    const value = Number(explicit[1]);
    if (Number.isFinite(value)) return value;
  }

  const compact = text.match(
    /(?:hybrid|pro|max|standard|std)[\s-]*(\d{2}(?:\.\d)?)/i,
  );
  if (compact) {
    const value = Number(compact[1]);
    if (Number.isFinite(value) && value >= 8 && value <= 22) return value;
  }

  return null;
}

function gearThicknessMm(gear: MasterGearRecord): number | null {
  const raw = gear.specs?.thickness_mm;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return extractThicknessMm(gear.model);
}

export function isThicknessCompatible(
  externalThickness: number | null,
  gearThickness: number | null,
): boolean {
  if (externalThickness == null || gearThickness == null) {
    return true;
  }
  return externalThickness === gearThickness;
}

function trigrams(text: string): Set<string> {
  const padded = `  ${text} `;
  const grams = new Set<string>();
  for (let i = 0; i < padded.length - 2; i += 1) {
    grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

/** Sorensen–Dice coefficient on character trigrams (0–1). */
export function trigramSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;

  const gramsA = trigrams(a);
  const gramsB = trigrams(b);
  if (gramsA.size === 0 && gramsB.size === 0) return 1;
  if (gramsA.size === 0 || gramsB.size === 0) return 0;

  let intersection = 0;
  for (const gram of gramsA) {
    if (gramsB.has(gram)) intersection += 1;
  }
  return (2 * intersection) / (gramsA.size + gramsB.size);
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0),
  );

  for (let i = 0; i <= a.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[a.length][b.length];
}

function levenshteinSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshteinDistance(a, b) / maxLen;
}

export function stringSimilarity(a: string, b: string): number {
  const trigram = trigramSimilarity(a, b);
  const levenshtein = levenshteinSimilarity(a, b);
  return Math.max(trigram, levenshtein * 0.95);
}

export function detectBrandFromText(
  text: string,
  knownBrands: string[],
): string | null {
  const lower = text.toLowerCase();

  for (const [alias, canonical] of Object.entries(BRAND_ALIASES)) {
    if (lower.includes(alias)) return canonical;
  }

  for (const brand of knownBrands) {
    if (lower.includes(brand.toLowerCase())) return brand;
  }

  return null;
}

function brandsMatch(externalBrand: string | null, gearBrand: string): boolean {
  if (!externalBrand) return false;
  return (
    normalizeBrandName(externalBrand).toLowerCase() ===
    normalizeBrandName(gearBrand).toLowerCase()
  );
}

function resolveTier(score: number, brandMatched: boolean): MatchTier {
  if (score >= 0.98) return "auto";
  if (brandMatched && score >= AUTO_MATCH_THRESHOLD) return "auto";
  if (score >= CANDIDATE_THRESHOLD) return "candidate";
  return "unmatched";
}

export function matchGearCandidate(
  external: ExternalProductInput,
  gear: MasterGearRecord,
  knownBrands: string[],
): GearMatchResult {
  const extractedThickness = extractThicknessMm(external.title);
  const gearThickness = gearThicknessMm(gear);
  const thicknessMatched = isThicknessCompatible(
    extractedThickness,
    gearThickness,
  );

  const extractedBrand =
    (external.brand ? normalizeBrandName(external.brand) : null) ??
    detectBrandFromText(external.title, knownBrands);

  const normalizedExternalTitle = normalizeComparisonText(external.title);
  const normalizedModel = normalizeComparisonText(`${gear.brand} ${gear.model}`);
  const normalizedModelOnly = normalizeComparisonText(gear.model);

  const brandMatched = brandsMatch(extractedBrand, gear.brand);
  const variantMatched = variantTokensCompatible(external.title, gear.model);

  let score = 0;
  if (thicknessMatched && variantMatched) {
    const againstFull = stringSimilarity(normalizedExternalTitle, normalizedModel);
    const againstModel = stringSimilarity(
      normalizedExternalTitle,
      normalizedModelOnly,
    );
    score = Math.max(againstFull, againstModel);

    if (brandMatched) {
      score = Math.min(1, score + 0.05);
    }
  }

  return {
    gear,
    score: Math.round(score * 100) / 100,
    tier: thicknessMatched ? resolveTier(score, brandMatched) : "unmatched",
    brandMatched,
    thicknessMatched,
    normalizedExternalTitle,
    normalizedModel: normalizedModelOnly,
    extractedThicknessMm: extractedThickness,
    extractedBrand,
  };
}

export function matchExternalProduct(
  external: ExternalProductInput,
  gears: MasterGearRecord[],
): GearMatchResult {
  const knownBrands = [...new Set(gears.map((gear) => gear.brand))];
  let best: GearMatchResult = {
    gear: null,
    score: 0,
    tier: "unmatched",
    brandMatched: false,
    thicknessMatched: false,
    normalizedExternalTitle: normalizeComparisonText(external.title),
    normalizedModel: "",
    extractedThicknessMm: extractThicknessMm(external.title),
    extractedBrand:
      (external.brand ? normalizeBrandName(external.brand) : null) ??
      detectBrandFromText(external.title, knownBrands),
  };

  for (const gear of gears) {
    const result = matchGearCandidate(external, gear, knownBrands);
    if (result.score > best.score) {
      best = { ...result, gear };
    } else if (
      result.score === best.score &&
      result.tier !== "unmatched" &&
      best.tier === "unmatched"
    ) {
      best = { ...result, gear };
    }
  }

  if (best.gear && best.tier === "unmatched") {
    best.gear = null;
  }

  return best;
}

export const MATCH_THRESHOLDS = {
  auto: AUTO_MATCH_THRESHOLD,
  candidate: CANDIDATE_THRESHOLD,
} as const;
