import { demandBrandRank } from "@/lib/catalog/demand-brands";
import type { PlayStyle } from "@/lib/catalog/paddle-specs";
import type {
  DiagnosisAnswers,
  DiagnosisBudget,
  DiagnosisCandidate,
  DiagnosisOutcome,
  DiagnosisShapePref,
  DiagnosisType,
  DiagnosisWeightPref,
} from "@/lib/diagnosis/types";
import { TYPE_COPY } from "@/lib/diagnosis/questions";

const LIGHT_OZ_MAX = 7.85;
const HEAVY_OZ_MIN = 8.0;

interface ActiveFilters {
  budget: DiagnosisBudget | null;
  weightPref: DiagnosisWeightPref | null;
  shapePref: DiagnosisShapePref | null;
}

export function resolveDiagnosisType(answers: DiagnosisAnswers): DiagnosisType {
  let control = 0;
  let power = 0;
  let balance = 0;

  if (answers.playPref === "control") control += 2;
  if (answers.playPref === "power") power += 2;
  if (answers.playPref === "balance") balance += 2;

  if (answers.concern === "too_lively") control += 2;
  if (answers.concern === "lacks_power") power += 2;

  const top = Math.max(control, power, balance);
  if (balance === top && balance > 0) return "balance";
  if (control === top) return "control";
  if (power === top) return "power";
  return "balance";
}

function preferredPlayStyles(type: DiagnosisType): PlayStyle[] {
  if (type === "control") return ["control", "spin"];
  if (type === "power") return ["power", "spin"];
  return ["all_court", "control", "power"];
}

function matchesBudget(price: number, budget: DiagnosisBudget): boolean {
  if (budget === "under_10k") return price <= 10_000;
  if (budget === "mid_10_20k") return price > 10_000 && price <= 20_000;
  return price >= 20_000;
}

function matchesWeight(
  weightOz: number | null,
  pref: DiagnosisWeightPref,
): boolean {
  if (pref === "unknown") return true;
  if (weightOz == null) return true;
  if (pref === "light") return weightOz <= LIGHT_OZ_MAX;
  return weightOz >= HEAVY_OZ_MIN;
}

function matchesShape(
  shape: string | null,
  pref: DiagnosisShapePref,
): boolean {
  if (pref === "unknown") return true;
  const s = shape?.toLowerCase() ?? "";
  if (pref === "wide_face") {
    return s === "standard" || s === "widebody" || s === "";
  }
  return s === "elongated";
}

function filterCandidates(
  candidates: DiagnosisCandidate[],
  filters: ActiveFilters,
): DiagnosisCandidate[] {
  return candidates.filter((c) => {
    if (filters.budget && !matchesBudget(c.effectivePrice, filters.budget)) {
      return false;
    }
    if (
      filters.weightPref &&
      filters.weightPref !== "unknown" &&
      !matchesWeight(c.weightOz, filters.weightPref)
    ) {
      return false;
    }
    if (
      filters.shapePref &&
      filters.shapePref !== "unknown" &&
      !matchesShape(c.shape, filters.shapePref)
    ) {
      return false;
    }
    return true;
  });
}

function scoreCandidate(
  c: DiagnosisCandidate,
  answers: DiagnosisAnswers,
  type: DiagnosisType,
): number {
  const styles = preferredPlayStyles(type);
  let score = 0;

  if (c.playStyle && styles.includes(c.playStyle)) score += 40;
  else if (c.playStyle === "all_court" && type === "balance") score += 35;

  if (answers.level === "beginner") {
    if (c.playStyle === "control" || c.playStyle === "all_court") score += 12;
    if (c.effectivePrice <= 20_000) score += 8;
  } else if (answers.level === "advanced") {
    if (c.playStyle === "power" || c.playStyle === "spin") score += 10;
  }

  const preferLight =
    answers.concern === "wrist_pain" || answers.weightPref === "light";
  const preferHeavy = answers.weightPref === "heavy";

  if (preferLight) {
    if (c.weightOz != null && c.weightOz <= LIGHT_OZ_MAX) score += 28;
    else if (c.weightOz == null) score += 6;
    else score -= 10;
  }
  if (preferHeavy && c.weightOz != null && c.weightOz >= HEAVY_OZ_MIN) {
    score += 18;
  }

  if (answers.concern === "too_lively" && c.playStyle === "control") {
    score += 12;
  }
  if (answers.concern === "lacks_power" && c.playStyle === "power") {
    score += 12;
  }

  if (answers.shapePref === "wide_face" && matchesShape(c.shape, "wide_face")) {
    score += 10;
  }
  if (answers.shapePref === "reach" && matchesShape(c.shape, "reach")) {
    score += 10;
  }

  score += Math.max(0, 12 - demandBrandRank(c.brand));
  score -= c.effectivePrice / 50_000;

  return score;
}

function pickTopThree(
  candidates: DiagnosisCandidate[],
  answers: DiagnosisAnswers,
  type: DiagnosisType,
): DiagnosisCandidate[] {
  const scored = [...candidates]
    .map((c) => ({ c, score: scoreCandidate(c, answers, type) }))
    .sort((a, b) => b.score - a.score);

  const picked: DiagnosisCandidate[] = [];
  const seenBrand = new Set<string>();

  for (const { c } of scored) {
    if (picked.length >= 3) break;
    const key = c.brand.toLowerCase();
    if (seenBrand.has(key) && scored.length > 6) continue;
    seenBrand.add(key);
    picked.push(c);
  }
  for (const { c } of scored) {
    if (picked.length >= 3) break;
    if (picked.some((p) => p.slug === c.slug)) continue;
    picked.push(c);
  }
  return picked;
}

export function runDiagnosis(
  candidates: DiagnosisCandidate[],
  answers: DiagnosisAnswers,
): DiagnosisOutcome {
  const type = resolveDiagnosisType(answers);
  const base: ActiveFilters = {
    budget: answers.budget,
    weightPref:
      answers.weightPref === "unknown" ? null : answers.weightPref,
    shapePref: answers.shapePref === "unknown" ? null : answers.shapePref,
  };

  const relaxSteps: ActiveFilters[] = [
    base,
    { budget: null, weightPref: base.weightPref, shapePref: base.shapePref },
    { budget: null, weightPref: null, shapePref: base.shapePref },
    { budget: null, weightPref: null, shapePref: null },
  ];

  let picks: DiagnosisCandidate[] = [];
  for (const filters of relaxSteps) {
    const pool = filterCandidates(candidates, filters);
    picks = pickTopThree(pool, answers, type);
    if (picks.length >= 3) break;
  }

  if (picks.length < 3) {
    picks = pickTopThree(candidates, answers, type);
  }

  const copy = TYPE_COPY[type];
  return {
    type,
    typeTitle: copy.title,
    typeDescription: copy.description,
    picks: picks.slice(0, 3),
  };
}