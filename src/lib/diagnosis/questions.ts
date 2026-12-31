import type {
  DiagnosisAnswers,
  DiagnosisBudget,
  DiagnosisConcern,
  DiagnosisLevel,
  DiagnosisPlayPref,
  DiagnosisShapePref,
  DiagnosisWeightPref,
} from "@/lib/diagnosis/types";

export interface DiagnosisQuestionOption<T extends string> {
  value: T;
  label: string;
}

export interface DiagnosisQuestionDef<T extends string> {
  id: string;
  prompt: string;
  options: DiagnosisQuestionOption<T>[];
}

export const DIAGNOSIS_QUESTIONS = [
  {
    id: "level",
    prompt: "レベルは？",
    options: [
      { value: "beginner", label: "始めたばかり" },
      { value: "intermediate", label: "中級" },
      { value: "advanced", label: "上級" },
    ],
  },
  {
    id: "playPref",
    prompt: "プレースタイルは？",
    options: [
      { value: "control", label: "ドロップ・ディンク中心" },
      { value: "power", label: "ドライブで攻める" },
      { value: "balance", label: "バランス" },
    ],
  },
  {
    id: "weightPref",
    prompt: "重さの好みは？",
    options: [
      { value: "light", label: "軽くて速い" },
      { value: "heavy", label: "重くて安定" },
      { value: "unknown", label: "わからない" },
    ],
  },
  {
    id: "budget",
    prompt: "予算は？",
    options: [
      { value: "under_10k", label: "1万円以下" },
      { value: "mid_10_20k", label: "1〜2万円" },
      { value: "over_20k", label: "2万円以上" },
    ],
  },
  {
    id: "concern",
    prompt: "気になることは？",
    options: [
      { value: "too_lively", label: "弾きすぎる" },
      { value: "lacks_power", label: "押し負ける" },
      { value: "wrist_pain", label: "手首・肘が痛い" },
      { value: "none", label: "初めて買う・特にない" },
    ],
  },
  {
    id: "shapePref",
    prompt: "形状の好みは？",
    options: [
      { value: "wide_face", label: "面が広い" },
      { value: "reach", label: "長くてリーチ" },
      { value: "unknown", label: "わからない" },
    ],
  },
] as const satisfies readonly DiagnosisQuestionDef<string>[];

export type DiagnosisQuestionId = (typeof DIAGNOSIS_QUESTIONS)[number]["id"];

export const TYPE_COPY: Record<
  "control" | "power" | "balance",
  { title: string; description: string; shareLabel: string }
> = {
  control: {
    title: "あなたはコントロールタイプ",
    description:
      "ネット前で止めて運ぶプレーに合う、反発を抑えめに感じやすいモデルが向きます。",
    shareLabel: "コントロール",
  },
  power: {
    title: "あなたはパワータイプ",
    description:
      "ドライブやプレースで押し込むプレーに合う、パワー寄りのモデルが向きます。",
    shareLabel: "パワー",
  },
  balance: {
    title: "あなたはバランスタイプ",
    description:
      "攻守を切り替えやすい、オールラウンド寄りのモデルが向きます。",
    shareLabel: "バランス",
  },
};

export function isCompleteAnswers(
  partial: Partial<Record<DiagnosisQuestionId, string>>,
): partial is Record<DiagnosisQuestionId, string> {
  return DIAGNOSIS_QUESTIONS.every((q) => {
    const v = partial[q.id as DiagnosisQuestionId];
    return typeof v === "string" && q.options.some((o) => o.value === v);
  });
}

export function toDiagnosisAnswers(
  raw: Record<DiagnosisQuestionId, string>,
): DiagnosisAnswers {
  return {
    level: raw.level as DiagnosisLevel,
    playPref: raw.playPref as DiagnosisPlayPref,
    weightPref: raw.weightPref as DiagnosisWeightPref,
    budget: raw.budget as DiagnosisBudget,
    concern: raw.concern as DiagnosisConcern,
    shapePref: raw.shapePref as DiagnosisShapePref,
  };
}