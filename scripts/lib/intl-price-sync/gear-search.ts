import type { MasterGearRecord } from "../../../src/lib/matching/matcher";

export function buildUsSearchKeyword(gear: MasterGearRecord): string {
  const modelCore = gear.model
    .replace(/pickleball paddle/gi, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+-\s+(?:standard|complete set|preorder).*$/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  return `${gear.brand} ${modelCore} pickleball paddle`.trim();
}
