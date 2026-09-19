import {
  detectBrandFromText,
  extractThicknessMm,
  isThicknessCompatible,
  matchGearCandidate,
  normalizeComparisonText,
  type ExternalProductInput,
  type MasterGearRecord,
} from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN } from "./constants";

/** Minimum model-token coverage for JP marketplace titles (often katakana). */
const JP_MODEL_TOKEN_COVERAGE_MIN = 0.34;

/** Katakana / romaji hints for model tokens stripped by normalizeComparisonText. */
const JP_MODEL_TOKEN_HINTS: Record<string, string[]> = {
  hyperion: ["ハイペリオン", "hyperion"],
  scorpeus: ["スコーピアス", "scorpeus"],
  perseus: ["ペルセウス", "perseus"],
  vision: ["ビジョン", "vision"],
  magnus: ["マグナス", "magnus"],
  infinity: ["インフィニティ", "infinity"],
  alpha: ["アルファ", "alpha"],
  prism: ["プリズム", "prism"],
  challenger: ["チャレンジャー", "challenger"],
  tempest: ["テンペスト", "tempest"],
  graphite: ["グラフ", "graphite"],
  champion: ["チャンピオン", "champion"],
};

export function buildJpSearchKeyword(gear: MasterGearRecord): string {
  return `${gear.brand} ${gear.model} ピックルボール パドル`;
}

/** Rakuten rejects some tokens (e.g. "&", single-byte "V") — normalize before search. */
export function sanitizeRakutenKeyword(keyword: string): string {
  return keyword
    .replace(/&/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => {
      if (!token) return false;
      if (/^[\x00-\x7F]+$/.test(token)) return token.length >= 2;
      return token.length >= 1;
    })
    .join(" ")
    .trim();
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

function modelTokenCoverage(model: string, title: string): number {
  const tokens = normalizeComparisonText(model)
    .split(/\s+/)
    .filter((token) => token.length >= 2 && token !== "pickleball" && token !== "paddle");

  if (tokens.length === 0) return 0;

  const titleLower = title.toLowerCase();
  let hits = 0;

  for (const token of tokens) {
    const hints = JP_MODEL_TOKEN_HINTS[token] ?? [token];
    if (hints.some((hint) => titleLower.includes(hint.toLowerCase()) || title.includes(hint))) {
      hits += 1;
    }
  }

  return hits / tokens.length;
}

function scoreJpListingForGear(
  external: ExternalProductInput,
  targetGear: MasterGearRecord,
  knownBrands: string[],
): number {
  const detectedBrand = detectBrandFromText(external.title, knownBrands);
  if (detectedBrand !== targetGear.brand) return 0;

  const listingThickness = extractThicknessMm(external.title);
  const gearThickness = gearThicknessMm(targetGear);
  if (!isThicknessCompatible(listingThickness, gearThickness)) return 0;

  const tokenCoverage = modelTokenCoverage(targetGear.model, external.title);
  if (tokenCoverage < JP_MODEL_TOKEN_COVERAGE_MIN) return 0;

  const match = matchGearCandidate(external, targetGear, knownBrands);
  return Math.max(match.score, tokenCoverage);
}

export function isLikelyJpPaddleListing(external: ExternalProductInput): boolean {
  if (external.currency === "JPY" && external.price < MIN_JP_PADDLE_PRICE_YEN) {
    return false;
  }

  const title = external.title.toLowerCase();
  if (/\b(ball|balls|ネット|バッグ|シューズ|グリップ|テープ|cover|case)\b/i.test(title)) {
    return false;
  }

  return true;
}

export function pickBestListingForGear(
  candidates: ExternalProductInput[],
  targetGear: MasterGearRecord,
  allGears: MasterGearRecord[],
): ExternalProductInput | null {
  const knownBrands = [...new Set(allGears.map((gear) => gear.brand))];
  let best: { external: ExternalProductInput; score: number } | null = null;

  for (const external of candidates) {
    if (!isLikelyJpPaddleListing(external)) continue;

    const score = scoreJpListingForGear(external, targetGear, knownBrands);
    if (score < JP_MODEL_TOKEN_COVERAGE_MIN) continue;

    if (!best || score > best.score) {
      best = { external, score };
    }
  }

  return best?.external ?? null;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
