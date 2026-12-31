"use server";

import { buildDiagnosisCandidates } from "@/lib/diagnosis/build-candidates";
import { runDiagnosis } from "@/lib/diagnosis/diagnosis-engine";
import { toDiagnosisAnswers, type DiagnosisQuestionId } from "@/lib/diagnosis/questions";
import type { DiagnosisAnswers, DiagnosisOutcome } from "@/lib/diagnosis/types";
import { getJpCatalogListingIndex } from "@/lib/catalog/jp-catalog-listing-index";

export async function computeDiagnosisOutcome(
  raw: Record<DiagnosisQuestionId, string>,
): Promise<DiagnosisOutcome> {
  const answers: DiagnosisAnswers = toDiagnosisAnswers(raw);
  const index = await getJpCatalogListingIndex();
  const candidates = buildDiagnosisCandidates(index);
  return runDiagnosis(candidates, answers);
}