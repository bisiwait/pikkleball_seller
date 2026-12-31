/**
 * Exhaustively verifies diagnosis yields 3 picks for all answer combos (live DB).
 * npx tsx scripts/test-diagnosis-engine.ts
 */
import { buildCatalogIndex } from "../src/lib/catalog/catalog-index";
import { buildDiagnosisCandidates } from "../src/lib/diagnosis/build-candidates";
import { runDiagnosis } from "../src/lib/diagnosis/diagnosis-engine";
import {
  DIAGNOSIS_QUESTIONS,
  toDiagnosisAnswers,
  type DiagnosisQuestionId,
} from "../src/lib/diagnosis/questions";
import { getPickleballCatalogForMarket } from "../src/lib/data/gears";

function cartesian<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (acc, cur) => acc.flatMap((prefix) => cur.map((v) => [...prefix, v])),
    [[]],
  );
}

async function main() {
  const gears = await getPickleballCatalogForMarket("jp");
  const index = buildCatalogIndex(gears, "JP", "jp");
  const candidates = buildDiagnosisCandidates(index);
  console.log(`Candidates with JP price: ${candidates.length}`);

  if (candidates.length < 3) {
    console.error("Need at least 3 priced candidates");
    process.exit(1);
  }

  const optionValues = DIAGNOSIS_QUESTIONS.map((q) =>
    q.options.map((o) => o.value),
  );
  const combos = cartesian(optionValues);
  let failures = 0;

  for (const values of combos) {
    const raw = Object.fromEntries(
      DIAGNOSIS_QUESTIONS.map((q, i) => [q.id, values[i]]),
    ) as Record<DiagnosisQuestionId, string>;
    const answers = toDiagnosisAnswers(raw);
    const outcome = runDiagnosis(candidates, answers);
    if (outcome.picks.length < 3) {
      failures += 1;
      console.error("Fewer than 3 picks:", raw, outcome.picks.length);
    }
  }

  console.log(`Tested ${combos.length} combinations, failures: ${failures}`);
  process.exit(failures > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});