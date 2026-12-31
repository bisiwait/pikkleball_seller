import type { PlayStyle } from "@/lib/catalog/paddle-specs";
import type { LowestOffer } from "@/types/gear";

export type DiagnosisLevel = "beginner" | "intermediate" | "advanced";
export type DiagnosisPlayPref = "control" | "power" | "balance";
export type DiagnosisWeightPref = "light" | "heavy" | "unknown";
export type DiagnosisBudget = "under_10k" | "mid_10_20k" | "over_20k";
export type DiagnosisConcern =
  | "too_lively"
  | "lacks_power"
  | "wrist_pain"
  | "none";
export type DiagnosisShapePref = "wide_face" | "reach" | "unknown";

export type DiagnosisType = "control" | "power" | "balance";

export interface DiagnosisAnswers {
  level: DiagnosisLevel;
  playPref: DiagnosisPlayPref;
  weightPref: DiagnosisWeightPref;
  budget: DiagnosisBudget;
  concern: DiagnosisConcern;
  shapePref: DiagnosisShapePref;
}

export interface DiagnosisCandidate {
  slug: string;
  brand: string;
  model: string;
  displayName: string;
  imageUrl: string | null;
  playStyle: PlayStyle | null;
  shape: string | null;
  weightOz: number | null;
  thicknessMm: number | null;
  effectivePrice: number;
  offer: LowestOffer;
}

export interface DiagnosisOutcome {
  type: DiagnosisType;
  typeTitle: string;
  typeDescription: string;
  picks: DiagnosisCandidate[];
}