import {
  getPaddleProfileTraits,
  type PaddleProfileInput,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import { formatShape, formatShapeJa } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import type { GearSimilarityEntry } from "@/lib/data/gears";
import type { GearWithPrices } from "@/types/gear";

export interface SimilarPaddleMatch {
  gear: GearWithPrices;
  score: number;
  reasons: string[];
}

export interface SimilarPaddleSlugMatch {
  slug: string;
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

function playStyleReason(style: PlayStyle, market: SiteMarket): string {
  if (market === "jp") {
    return {
      power: "同じ攻撃型",
      control: "同じ守備・精密型",
      all_court: "同じオールラウンド",
      spin: "同じスピン重視",
    }[style];
  }

  return {
    power: "Same power profile",
    control: "Same control profile",
    all_court: "Same all-court profile",
    spin: "Same spin profile",
  }[style];
}

export function computeSimilarityScore(
  base: PaddleProfileInput,
  candidate: PaddleProfileInput,
  market: SiteMarket = "jp",
): { score: number; reasons: string[] } {
  const baseTraits = getPaddleProfileTraits(base, market);
  const candidateTraits = getPaddleProfileTraits(candidate, market);
  let score = 0;
  const reasons: string[] = [];

  if (
    baseTraits.playStyle &&
    baseTraits.playStyle === candidateTraits.playStyle
  ) {
    score += 30;
    reasons.push(playStyleReason(baseTraits.playStyle, market));
  }

  const baseThickness = asNumber(base.specs.thickness_mm);
  const candidateThickness = asNumber(candidate.specs.thickness_mm);
  if (
    baseThickness != null &&
    candidateThickness != null &&
    baseThickness === candidateThickness
  ) {
    score += 25;
    reasons.push(
      market === "jp"
        ? `${baseThickness}mm コア`
        : `${baseThickness}mm core`,
    );
  }

  const baseShape = asString(base.specs.shape)?.toLowerCase();
  const candidateShape = asString(candidate.specs.shape)?.toLowerCase();
  if (baseShape && candidateShape && baseShape === candidateShape) {
    score += 20;
    const shapeLabel =
      market === "jp" ? formatShapeJa(baseShape) : formatShape(baseShape);
    reasons.push(
      market === "jp" ? `同じ${shapeLabel}形状` : `Same ${shapeLabel} shape`,
    );
  }

  if (
    baseTraits.generationKey &&
    baseTraits.generationKey === candidateTraits.generationKey
  ) {
    score += 15;
    reasons.push(
      baseTraits.generationLabel ??
        (market === "jp" ? "同じ世代" : "Same generation"),
    );
  }

  if (
    baseTraits.surfaceKey &&
    baseTraits.surfaceKey === candidateTraits.surfaceKey
  ) {
    score += 10;
    reasons.push(
      candidateTraits.surfaceLabel ??
        (market === "jp" ? "同じフェイス素材" : "Same face material"),
    );
  }

  if (baseTraits.coreKey && baseTraits.coreKey === candidateTraits.coreKey) {
    score += 10;
    reasons.push(
      candidateTraits.coreLabel ?? (market === "jp" ? "同じコア" : "Same core"),
    );
  }

  if (base.brand.toLowerCase() === candidate.brand.toLowerCase()) {
    score += 5;
    reasons.push(market === "jp" ? "同ブランド" : "Same brand");
  }

  return { score, reasons: reasons.slice(0, 3) };
}

function toSimilarityInput(
  gear: GearSimilarityEntry | GearWithPrices,
): PaddleProfileInput {
  return {
    brand: gear.brand,
    model: gear.model,
    specs: gear.specs,
  };
}

export function findSimilarPaddleSlugMatches(
  gear: GearSimilarityEntry | GearWithPrices,
  catalog: GearSimilarityEntry[],
  limit = 4,
  market: SiteMarket = "jp",
): SimilarPaddleSlugMatch[] {
  const base = toSimilarityInput(gear);

  return catalog
    .filter((candidate) => candidate.id !== gear.id)
    .map((candidate) => {
      const { score, reasons } = computeSimilarityScore(
        base,
        toSimilarityInput(candidate),
        market,
      );
      return { slug: candidate.slug, score, reasons };
    })
    .filter((match) => match.score >= 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function findSimilarPaddles(
  gear: GearWithPrices,
  catalog: GearWithPrices[],
  limit = 4,
  market: SiteMarket = "jp",
): SimilarPaddleMatch[] {
  return findSimilarPaddleSlugMatches(gear, catalog, limit, market)
    .map((match) => {
      const candidate = catalog.find((item) => item.slug === match.slug);
      if (!candidate) return null;
      return { gear: candidate, score: match.score, reasons: match.reasons };
    })
    .filter((match): match is SimilarPaddleMatch => match != null);
}

export { buildCompareUrl } from "@/lib/compare/compare-store";
