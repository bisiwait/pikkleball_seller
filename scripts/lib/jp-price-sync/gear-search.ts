import {
  detectBrandFromText,
  extractThicknessMm,
  isThicknessCompatible,
  matchGearCandidate,
  normalizeComparisonText,
  variantTokensCompatible,
  type ExternalProductInput,
  type MasterGearRecord,
} from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN, JP_LISTING_AUTO_MIN_SCORE } from "./constants";

/** Minimum model-token coverage for JP marketplace titles (often katakana). */
const JP_MODEL_TOKEN_COVERAGE_MIN = 0.25;

/** Romaji / katakana terms used in Rakuten and Amazon.co.jp search queries. */
const JP_BRAND_SEARCH_ALIASES: Record<string, string[]> = {
  "Six Zero": ["Six Zero", "sixzero", "シックスゼロ", "6.0"],
  "Vatic Pro": ["Vatic Pro", "Vatic", "バティックプロ", "バティック"],
  Honolulu: ["Honolulu", "Honolulu Pickleball", "ホノルル", "808"],
  "Bread & Butter": [
    "Bread Butter",
    "Bread and Butter",
    "B&B",
    "ブレッドアンドバター",
    "ブレッド＆バター",
  ],
  "11SIX24": ["11SIX24", "11six24", "11624"],
  Friday: ["Friday", "Friday Pickleball", "フライデー"],
  JOOLA: ["JOOLA", "joola", "ヨーラ", "ユーラ"],
  Selkirk: ["Selkirk", "selkirk", "セルカーク"],
  CRBN: ["CRBN", "crbn"],
  Paddletek: ["Paddletek", "paddletek", "パドルテック"],
  Gearbox: ["Gearbox", "gearbox", "ギアボックス"],
  Franklin: ["Franklin", "franklin", "フランクリン"],
  Diadem: ["Diadem", "diadem", "ダイアデム"],
  Head: ["Head", "head", "ヘッド"],
  Wilson: ["Wilson", "wilson", "ウィルソン"],
};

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
  ruby: ["ルビー", "ruby"],
  invicta: ["インビクタ", "invikta", "invicta"],
  halogen: ["ハロゲン", "halogen"],
  wave: ["ウェーブ", "wave"],
  warrior: ["ウォリアー", "warrior"],
  edge: ["エッジ", "edge"],
  blucore: ["ブルーコア", "blucore"],
  rush: ["ラッシュ", "rush"],
  nexus: ["ネクサス", "nexus"],
  helix: ["ヘリックス", "helix"],
  power: ["パワー", "power"],
  control: ["コントロール", "control"],
  elongated: ["イロンゲイテッド", "elongated"],
  standard: ["スタンダード", "standard"],
  pro: ["プロ", "pro"],
  cfs: ["cfs"],
  c2: ["c2"],
  cgs: ["cgs"],
  cas: ["cas"],
  ss25: ["ss25"],
  black: ["black", "ブラック"],
  diamond: ["diamond", "ダイヤ", "ダイヤモンド"],
  double: ["double", "ダブル"],
  flash: ["flash", "フラッシュ"],
  v7: ["v7", "V7"],
  artisan: ["artisan", "アーティザン"],
  original: ["original", "オリジナル"],
  hybrid: ["hybrid", "ハイブリッド"],
  series: ["series", "シリーズ"],
  bantam: ["bantam", "バンタム"],
  tko: ["tko", "TKO"],
  dynasty: ["dynasty", "ダイナスティ"],
  signature: ["signature", "シグネチャ"],
  radical: ["radical", "ラディカル"],
  extreme: ["extreme", "エクストリーム"],
  tour: ["tour", "ツアー"],
  vesper: ["vesper", "ヴェスパー", "ベスパー"],
  luxx: ["luxx", "LUXX", "ラックス"],
  amped: ["amped", "アンプド"],
  epic: ["epic", "エピック"],
  icon: ["icon", "アイコン"],
  ultimate: ["ultimate", "アルティメット"],
  "2x": ["2x", "2X", "ツーエックス"],
  "1x": ["1x", "1X", "ワンエックス"],
  h14: ["h-14", "h14", "H-14", "H14", "エイチ14"],
  h12: ["h-12", "h12", "H-12", "H12", "エイチ12"],
  "3s": ["3s", "3S"],
  iv: ["iv", "IV"],
  cx14e: ["cx14e", "CX14E", "cx14"],
  c45: ["c45", "C45"],
  c12: ["c12", "C12"],
  crbn: ["crbn", "CRBN"],
  dbd: ["double black diamond", "dbd", "ダブルブラックダイヤ"],
};

const GENERIC_MODEL_TOKENS = new Set([
  "pickleball",
  "paddle",
  "series",
  "the",
  "mm",
]);

/** Model tokens that appear in many unrelated JP listings (e.g. オリジナル, Artisan board). */
const WEAK_MODEL_TOKENS = new Set(["original", "artisan"]);

function stripModelForSearch(model: string, brand: string): string {
  return model
    .replace(/pickleball paddle/gi, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+-\s+(?:standard|complete set|preorder).*$/gi, " ")
    .replace(new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+`, "i"), " ")
    .replace(/^the\s+/i, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function modelTokensForCoverage(model: string, brand: string): string[] {
  return normalizeComparisonText(model)
    .split(/\s+/)
    .flatMap((token) => {
      const variants = [token];
      if (token.includes("-")) {
        variants.push(token.replace(/-/g, ""));
        variants.push(token.replace(/-/g, " "));
      }
      return variants;
    })
    .map((token) => token.trim())
    .filter((token) => {
      if (!token) return false;
      if (token === brand.toLowerCase()) return false;
      if (GENERIC_MODEL_TOKENS.has(token)) return false;
      if (/^\d+(?:\.\d+)?$/.test(token)) return false;
      if (/[0-9]/.test(token)) return true;
      return token.length >= 2;
    });
}

function tokenCoverageMin(tokenCount: number): number {
  if (tokenCount <= 1) return 1;
  if (tokenCount === 2) return 0.2;
  return JP_MODEL_TOKEN_COVERAGE_MIN;
}

function listingDeclaresTargetBrand(title: string, brand: string): boolean {
  const terms = JP_BRAND_SEARCH_ALIASES[brand] ?? [brand];
  const lower = title.toLowerCase();

  for (const term of terms) {
    const trimmed = term.trim();
    if (!trimmed) continue;
    if (/[\u3040-\u30ff]/.test(trimmed)) {
      if (title.includes(trimmed)) return true;
      continue;
    }
    if (trimmed.length >= 2 && lower.includes(trimmed.toLowerCase())) {
      return true;
    }
  }

  return lower.includes(brand.toLowerCase());
}

export function buildJpSearchKeyword(gear: MasterGearRecord): string {
  const modelCore = stripModelForSearch(gear.model, gear.brand);
  return `${gear.brand} ${modelCore} ピックルボール パドル`;
}

/** Shorter fallback when the full model string returns no usable hits. */
export function buildJpSearchKeywordFallback(gear: MasterGearRecord): string {
  const tokens = modelTokensForCoverage(gear.model, gear.brand).slice(0, 3);
  return `${gear.brand} ${tokens.join(" ")} パドル`;
}

/** Ordered unique keywords — primary, alias brand, katakana, compact fallback. */
export function buildJpSearchKeywords(gear: MasterGearRecord): string[] {
  const modelCore = stripModelForSearch(gear.model, gear.brand);
  const fallbackTokens = modelTokensForCoverage(gear.model, gear.brand).slice(0, 4);
  const brandTerms = JP_BRAND_SEARCH_ALIASES[gear.brand] ?? [gear.brand];
  const keywords: string[] = [];

  const push = (value: string) => {
    const normalized = value.replace(/\s+/g, " ").trim();
    if (normalized && !keywords.includes(normalized)) {
      keywords.push(normalized);
    }
  };

  push(buildJpSearchKeyword(gear));
  push(`${gear.brand} ${modelCore} パドル`);
  push(buildJpSearchKeywordFallback(gear));

  for (const brandTerm of brandTerms.slice(0, 3)) {
    if (brandTerm === gear.brand) continue;
    push(`${brandTerm} ${modelCore} ピックルボール パドル`);
    if (fallbackTokens.length > 0) {
      push(`${brandTerm} ${fallbackTokens.slice(0, 2).join(" ")} パドル`);
    }
  }

  const katakanaBrand = brandTerms.find((term) => /[\u3040-\u30ff]/.test(term));
  if (katakanaBrand && fallbackTokens.length > 0) {
    push(`${katakanaBrand} ${fallbackTokens.slice(0, 2).join(" ")} ピックルボール パドル`);
  }

  return keywords.slice(0, 3);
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

function modelTokenCoverage(model: string, title: string, brand: string): number {
  const tokens = modelTokensForCoverage(model, brand);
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
  if (!detectedBrand || detectedBrand !== targetGear.brand) return 0;
  if (!listingDeclaresTargetBrand(external.title, targetGear.brand)) return 0;

  const listingThickness = extractThicknessMm(external.title);
  const gearThickness = gearThicknessMm(targetGear);
  if (!isThicknessCompatible(listingThickness, gearThickness)) return 0;

  if (!variantTokensCompatible(external.title, targetGear.model)) return 0;

  const tokens = modelTokensForCoverage(targetGear.model, targetGear.brand);
  const tokenCoverage = modelTokenCoverage(targetGear.model, external.title, targetGear.brand);
  const coverageMin = tokenCoverageMin(tokens.length);
  if (tokenCoverage < coverageMin) return 0;

  const match = matchGearCandidate(external, targetGear, knownBrands);
  if (match.score < JP_LISTING_AUTO_MIN_SCORE) return 0;

  const modelTokens = modelTokensForCoverage(targetGear.model, targetGear.brand);
  if (
    modelTokens.some((token) => WEAK_MODEL_TOKENS.has(token)) &&
    match.score < 0.9
  ) {
    return 0;
  }

  return match.score;
}

export function isLikelyJpPaddleListing(external: ExternalProductInput): boolean {
  if (external.currency === "JPY" && external.price < MIN_JP_PADDLE_PRICE_YEN) {
    return false;
  }

  const title = external.title.toLowerCase();
  if (/\b(ball|balls|ネット|バッグ|シューズ|グリップ|テープ|cover|case)\b/i.test(title)) {
    return false;
  }

  if (/cutting board|カッティングボード|まな板|j\.k\. adams/i.test(external.title)) {
    return false;
  }

  return true;
}

export function pickBestListingForGear(
  candidates: ExternalProductInput[],
  targetGear: MasterGearRecord,
  allGears: MasterGearRecord[],
): ExternalProductInput | null {
  return pickBestListingMatch(candidates, targetGear, allGears)?.external ?? null;
}

export type JpListingRejectReason =
  | "no_results"
  | "brand"
  | "thickness"
  | "token_coverage"
  | "score_below_0.8"
  | "accessory"
  | "price_below_10000";

/** Why a listing fails JP auto-match (diagnostics only — thresholds unchanged). */
export function explainJpListingRejection(
  external: ExternalProductInput,
  targetGear: MasterGearRecord,
  knownBrands: string[],
): JpListingRejectReason | null {
  if (external.currency === "JPY" && external.price < MIN_JP_PADDLE_PRICE_YEN) {
    return "price_below_10000";
  }

  const title = external.title.toLowerCase();
  if (
    /\b(ball|balls|ネット|バッグ|シューズ|グリップ|テープ|cover|case)\b/i.test(title) ||
    /cutting board|カッティングボード|まな板|j\.k\. adams/i.test(external.title)
  ) {
    return "accessory";
  }

  const detectedBrand = detectBrandFromText(external.title, knownBrands);
  if (!detectedBrand || detectedBrand !== targetGear.brand) return "brand";
  if (!listingDeclaresTargetBrand(external.title, targetGear.brand)) return "brand";

  const listingThickness = extractThicknessMm(external.title);
  const gearThickness = gearThicknessMm(targetGear);
  if (!isThicknessCompatible(listingThickness, gearThickness)) return "thickness";

  if (!variantTokensCompatible(external.title, targetGear.model)) return "token_coverage";

  const tokens = modelTokensForCoverage(targetGear.model, targetGear.brand);
  const tokenCoverage = modelTokenCoverage(targetGear.model, external.title, targetGear.brand);
  const coverageMin = tokenCoverageMin(tokens.length);
  if (tokenCoverage < coverageMin) return "token_coverage";

  const match = matchGearCandidate(external, targetGear, knownBrands);
  if (match.score < JP_LISTING_AUTO_MIN_SCORE) return "score_below_0.8";

  const modelTokens = modelTokensForCoverage(targetGear.model, targetGear.brand);
  if (
    modelTokens.some((token) => WEAK_MODEL_TOKENS.has(token)) &&
    match.score < 0.9
  ) {
    return "score_below_0.8";
  }

  return null;
}

export interface JpGearSearchDiagnosis {
  picked: { external: ExternalProductInput; score: number } | null;
  candidatesCount: number;
  bestScore: number | null;
  bestTitle: string | null;
  rejectReason: JpListingRejectReason | "no_results";
}

/** Observability for sync_audit — does not change pickBestListingMatch behavior. */
export function diagnoseJpGearSearch(
  candidates: ExternalProductInput[],
  targetGear: MasterGearRecord,
  allGears: MasterGearRecord[],
): JpGearSearchDiagnosis {
  const picked = pickBestListingMatch(candidates, targetGear, allGears);
  if (picked) {
    return {
      picked,
      candidatesCount: candidates.length,
      bestScore: picked.score,
      bestTitle: picked.external.title,
      rejectReason: "no_results",
    };
  }

  if (candidates.length === 0) {
    return {
      picked: null,
      candidatesCount: 0,
      bestScore: null,
      bestTitle: null,
      rejectReason: "no_results",
    };
  }

  const knownBrands = [...new Set(allGears.map((gear) => gear.brand))];
  let bestScore = 0;
  let bestTitle: string | null = null;
  let rejectReason: JpListingRejectReason = "score_below_0.8";

  for (const external of candidates) {
    const match = matchGearCandidate(external, targetGear, knownBrands);
    if (match.score > bestScore) {
      bestScore = match.score;
      bestTitle = external.title;
      const reason = explainJpListingRejection(external, targetGear, knownBrands);
      if (reason) rejectReason = reason;
    }
  }

  return {
    picked: null,
    candidatesCount: candidates.length,
    bestScore: bestScore > 0 ? bestScore : null,
    bestTitle,
    rejectReason,
  };
}

export function pickBestListingMatch(
  candidates: ExternalProductInput[],
  targetGear: MasterGearRecord,
  allGears: MasterGearRecord[],
): { external: ExternalProductInput; score: number } | null {
  const knownBrands = [...new Set(allGears.map((gear) => gear.brand))];
  let best: { external: ExternalProductInput; score: number } | null = null;

  for (const external of candidates) {
    if (!isLikelyJpPaddleListing(external)) continue;

    const score = scoreJpListingForGear(external, targetGear, knownBrands);
    if (score < JP_LISTING_AUTO_MIN_SCORE) continue;

    if (!best || score > best.score) {
      best = { external, score };
    }
  }

  return best;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
