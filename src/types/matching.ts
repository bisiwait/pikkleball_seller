/** Shared types for batch price-matching scripts (not for runtime matching). */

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