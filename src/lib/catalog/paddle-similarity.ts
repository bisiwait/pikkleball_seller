import {
  getPaddleProfileTraits,
  type PaddleProfileInput,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import { formatShapeJa } from "@/lib/format";
import type { GearWithPrices } from "@/types/gear";

export interface SimilarPaddleMatch {
  gear: GearWithPrices;
  score: number;
  reasons: string[];
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toProfileInput(gear: GearWithPrices): PaddleProfileInput {
  return {
    brand: gear.brand,
    model: gear.model,
    specs: gear.specs,
  };
}

function playStyleReason(style: PlayStyle): string {
  return {
    power: "同じ攻撃型",
    control: "同じ守備・精密型",
    all_court: "同じオールラウンド",
    spin: "同じスピン重視",
  }[style];
}

export function computeSimilarityScore(
  base: PaddleProfileInput,
  candidate: PaddleProfileInput,
): { score: number; reasons: string[] } {
  const baseTraits = getPaddleProfileTraits(base);
  const candidateTraits = getPaddleProfileTraits(candidate);
  let score = 0;
  const reasons: string[] = [];

  if (
    baseTraits.playStyle &&
    baseTraits.playStyle === candidateTraits.playStyle
  ) {
    score += 30;
    reasons.push(playStyleReason(baseTraits.playStyle));
  }

  const baseThickness = asNumber(base.specs.thickness_mm);
  const candidateThickness = asNumber(candidate.specs.thickness_mm);
  if (
    baseThickness != null &&
    candidateThickness != null &&
    baseThickness === candidateThickness
  ) {
    score += 25;
    reasons.push(`${baseThickness}mm コア`);
  }

  const baseShape = asString(base.specs.shape)?.toLowerCase();
  const candidateShape = asString(candidate.specs.shape)?.toLowerCase();
  if (baseShape && candidateShape && baseShape === candidateShape) {
    score += 20;
    reasons.push(`同じ${formatShapeJa(baseShape)}形状`);
  }

  if (
    baseTraits.generationKey &&
    baseTraits.generationKey === candidateTraits.generationKey
  ) {
    score += 15;
    reasons.push(baseTraits.generationLabel ?? "同じ世代");
  }

  if (
    baseTraits.surfaceKey &&
    baseTraits.surfaceKey === candidateTraits.surfaceKey
  ) {
    score += 10;
    reasons.push(candidateTraits.surfaceLabel ?? "同じフェイス素材");
  }

  if (baseTraits.coreKey && baseTraits.coreKey === candidateTraits.coreKey) {
    score += 10;
    reasons.push(candidateTraits.coreLabel ?? "同じコア");
  }

  if (base.brand.toLowerCase() === candidate.brand.toLowerCase()) {
    score += 5;
    reasons.push("同ブランド");
  }

  return { score, reasons: reasons.slice(0, 3) };
}

export function findSimilarPaddles(
  gear: GearWithPrices,
  catalog: GearWithPrices[],
  limit = 4,
): SimilarPaddleMatch[] {
  const base = toProfileInput(gear);

  return catalog
    .filter((candidate) => candidate.id !== gear.id)
    .map((candidate) => {
      const { score, reasons } = computeSimilarityScore(base, toProfileInput(candidate));
      return { gear: candidate, score, reasons };
    })
    .filter((match) => match.score >= 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function buildCompareUrl(slugs: string[]): string {
  const unique = [...new Set(slugs.filter(Boolean))].slice(0, 3);
  if (unique.length < 2) return "/pickleball";
  return `/pickleball/compare?slugs=${unique.join(",")}`;
}
