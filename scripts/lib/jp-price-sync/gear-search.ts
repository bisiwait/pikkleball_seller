import {
  matchExternalProduct,
  MATCH_THRESHOLDS,
  type ExternalProductInput,
  type MasterGearRecord,
} from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN } from "./constants";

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
  let best: { external: ExternalProductInput; score: number } | null = null;

  for (const external of candidates) {
    if (!isLikelyJpPaddleListing(external)) continue;

    const match = matchExternalProduct(external, allGears);
    if (match.gear?.id !== targetGear.id) continue;
    if (match.tier !== "auto" && match.score < MATCH_THRESHOLDS.auto) continue;

    if (!best || match.score > best.score) {
      best = { external, score: match.score };
    }
  }

  return best?.external ?? null;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
