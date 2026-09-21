import { formatShapeJa } from "@/lib/format";
import type { Gear } from "@/types/gear";

export type PlayStyle = "power" | "control" | "all_court" | "spin";

export const PLAY_STYLE_OPTIONS: { value: PlayStyle; label: string }[] = [
  { value: "power", label: "パワー（攻撃型）" },
  { value: "control", label: "コントロール（守備・精密型）" },
  { value: "all_court", label: "オールラウンド" },
  { value: "spin", label: "スピン重視" },
];

export const GENERATION_OPTIONS: { value: string; label: string }[] = [
  { value: "gen5", label: "第5世代" },
  { value: "gen4", label: "第4世代" },
  { value: "gen3", label: "第3世代" },
  { value: "gen2", label: "第2世代" },
  { value: "gen1", label: "第1世代" },
];

export const SURFACE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "raw_carbon", label: "ローカーボン" },
  { value: "carbon_fiber", label: "カーボン繊維" },
  { value: "toray_t700", label: "東レ T700 カーボン" },
  { value: "graphite", label: "グラファイト" },
  { value: "fiberglass", label: "ガラス繊維" },
  { value: "kevlar", label: "ケブラ" },
  { value: "composite", label: "コンポジット" },
];

export const CORE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "polymer_honeycomb", label: "ポリマーハニカム" },
  { value: "honeyfoam", label: "ハニフォーム" },
  { value: "honeycomb", label: "ハニカム" },
  { value: "nomex", label: "ノメックスハニカム" },
];

export interface PaddleProfileTraits {
  playStyle: PlayStyle | null;
  generationKey: string | null;
  generationLabel: string | null;
  surfaceKey: string | null;
  surfaceLabel: string | null;
  coreKey: string | null;
  coreLabel: string | null;
}

export interface PaddleProfileInput {
  brand: string;
  model: string;
  specs: Gear["specs"];
}

export interface PaddleProfile {
  playStyle: PlayStyle | null;
  playStyleLabel: string | null;
  generation: string | null;
  surfaceLabel: string | null;
  coreLabel: string | null;
  shapeLabel: string | null;
  thicknessLabel: string | null;
  description: string;
  highlights: string[];
}

const PLAY_STYLE_LABELS: Record<PlayStyle, string> = Object.fromEntries(
  PLAY_STYLE_OPTIONS.map((option) => [option.value, option.label]),
) as Record<PlayStyle, string>;

const CORE_LABELS: Record<string, string> = {
  polymer_honeycomb: "ポリマーハニカム",
  honeycomb: "ハニカム",
  honeyfoam: "ハニフォーム",
  foam: "フォーム",
  nomex: "ノメックスハニカム",
};

const SURFACE_LABELS: Record<string, string> = {
  raw_carbon: "ローカーボン",
  carbon_fiber: "カーボン繊維",
  toray_t700: "東レ T700 カーボン",
  fiberglass: "ガラス繊維（ファイバーグラス）",
  kevlar: "ケブラ",
  aramid: "アラミド",
  graphite: "グラファイト",
  composite: "コンポジット",
};

const POWER_MODEL_PATTERNS = [
  /\bpower\b/i,
  /\bperseus\b/i,
  /\bmagnus\b/i,
  /\btempest\b(?!.*wave pro-c)/i,
  /\bhyperion pro\b/i,
  /\bcrbn\b/i,
  /\binvicta\b/i,
  /\balpha\b/i,
  /\bblack diamond\b/i,
  /\bprism flash\b/i,
  /\b18k power\b/i,
  /\bgbx power\b/i,
  /\btko-x\b/i,
  /\bradical pro\b/i,
  /\bextreme tour\b/i,
];

const CONTROL_MODEL_PATTERNS = [
  /\bcontrol\b/i,
  /\bwave pro-c\b/i,
  /\bvesper control\b/i,
  /\bvision\b/i,
  /\bdouble vision\b/i,
  /\bscorpeus\b/i,
  /\bsapphire\b/i,
  /\bquartz\b/i,
  /\bicon\b/i,
  /\bstandard\b/i,
  /\bchallenger\b/i,
];

const SPIN_MODEL_PATTERNS = [/\bspin\b/i, /\bcfs\b/i, /\bcrbn\b/i];

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeSpecToken(value: string): string {
  return value.toLowerCase().replace(/[\s-]+/g, "_");
}

function looksJapanese(text: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
}

function resolveMaterialKey(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const normalized = normalizeSpecToken(raw);
  if (SURFACE_LABELS[normalized] || CORE_LABELS[normalized]) return normalized;

  const aliases: Record<string, string> = {
    carbon: "carbon_fiber",
    carbon_fibre: "carbon_fiber",
    t700: "toray_t700",
    t_700: "toray_t700",
    rawcarbon: "raw_carbon",
    polymer: "polymer_honeycomb",
    nomex_honeycomb: "nomex",
    foam: "foam",
  };

  return aliases[normalized] ?? null;
}

export function inferGeneration(model: string, brand: string): string | null {
  const key = inferGenerationKey(model, brand);
  if (!key) return null;
  return GENERATION_OPTIONS.find((option) => option.value === key)?.label ?? null;
}

export function inferGenerationKey(model: string, brand: string): string | null {
  const text = `${brand} ${model}`;

  if (/\bpro\s*iv\b|\bpro\s*4\b|\biv\b(?!\s*mm)/i.test(text) && !/\bpro\s*v\b/i.test(text)) {
    return "gen4";
  }
  if (/\bpro\s*v\b|\bgen(?:eration)?\s*5\b|\b5th\s*gen\b/i.test(text)) {
    return "gen5";
  }
  if (/\b3s\b|\bpro\s*iii\b|\bgen(?:eration)?\s*3\b|\bgen-3\b|\bgen\s*3\b/i.test(text)) {
    return "gen3";
  }
  if (/\bpro\s*ii\b|\bgen(?:eration)?\s*2\b|\bgen-2\b|\bgen\s*2\b/i.test(text)) {
    return "gen2";
  }
  if (/\bpro\s*i\b|\bgen(?:eration)?\s*1\b|\bgen-1\b|\bgen\s*1\b/i.test(text)) {
    return "gen1";
  }

  return null;
}

export function inferPlayStyle(input: PaddleProfileInput): PlayStyle | null {
  const model = input.model;
  const thickness = asNumber(input.specs.thickness_mm);
  const shape = asString(input.specs.shape)?.toLowerCase();

  if (SPIN_MODEL_PATTERNS.some((pattern) => pattern.test(model))) {
    return "spin";
  }
  if (CONTROL_MODEL_PATTERNS.some((pattern) => pattern.test(model))) {
    return "control";
  }
  if (POWER_MODEL_PATTERNS.some((pattern) => pattern.test(model))) {
    return "power";
  }

  if (thickness != null) {
    if (thickness >= 16 && shape === "elongated") return "power";
    if (thickness <= 14.3) return "control";
    if (thickness >= 16) return "power";
  }

  if (shape === "elongated") return "power";
  if (shape === "standard" || shape === "widebody") return "control";
  if (shape === "hybrid") return "all_court";

  return "all_court";
}

export function inferSurfaceKey(
  specs: Gear["specs"],
  model: string,
): string | null {
  const surfaceKey = resolveMaterialKey(asString(specs.surface));
  if (surfaceKey && SURFACE_LABELS[surfaceKey]) return surfaceKey;

  const faceMaterialKey = resolveMaterialKey(asString(specs.face_material));
  if (faceMaterialKey && SURFACE_LABELS[faceMaterialKey]) return faceMaterialKey;

  if (specs.raw_carbon === true) return "raw_carbon";
  if (/\bgraphite\b/i.test(model)) return "graphite";
  if (/\bfiberglass\b/i.test(model)) return "fiberglass";
  if (/\bcarbon\b/i.test(model)) return "carbon_fiber";

  return null;
}

export function inferCoreKey(specs: Gear["specs"], model: string): string | null {
  const coreKey = resolveMaterialKey(asString(specs.core));
  if (coreKey && CORE_LABELS[coreKey]) return coreKey;
  if (/\bhoneyfoam\b/i.test(model)) return "honeyfoam";
  return "polymer_honeycomb";
}

export function getPaddleProfileTraits(input: PaddleProfileInput): PaddleProfileTraits {
  const playStyle = inferPlayStyle(input);
  const generationKey = inferGenerationKey(input.model, input.brand);
  const surfaceKey = inferSurfaceKey(input.specs, input.model);
  const coreKey = inferCoreKey(input.specs, input.model);

  return {
    playStyle,
    generationKey,
    generationLabel: generationKey
      ? (GENERATION_OPTIONS.find((option) => option.value === generationKey)?.label ??
        null)
      : null,
    surfaceKey,
    surfaceLabel: surfaceKey ? (SURFACE_LABELS[surfaceKey] ?? null) : null,
    coreKey,
    coreLabel: coreKey ? (CORE_LABELS[coreKey] ?? null) : null,
  };
}

export function gearMatchesQuery(input: PaddleProfileInput, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const profile = buildPaddleProfile(input);
  const traits = getPaddleProfileTraits(input);
  const haystack = [
    input.brand,
    input.model,
    profile.description,
    profile.playStyleLabel,
    traits.generationLabel,
    traits.surfaceLabel,
    traits.coreLabel,
    profile.shapeLabel,
    profile.thicknessLabel,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return normalized
    .split(/\s+/)
    .every((token) => haystack.includes(token));
}

export function formatCoreMaterialJa(
  specs: Gear["specs"],
  model: string,
): string | null {
  const coreKey = resolveMaterialKey(asString(specs.core));
  if (coreKey && CORE_LABELS[coreKey]) return CORE_LABELS[coreKey];

  if (/\bhoneyfoam\b/i.test(model)) return CORE_LABELS.honeyfoam;
  if (/\bpolymer\b/i.test(model) || /\bhoneycomb\b/i.test(model)) {
    return CORE_LABELS.polymer_honeycomb;
  }

  return CORE_LABELS.polymer_honeycomb;
}

export function formatSurfaceMaterialJa(
  specs: Gear["specs"],
  model: string,
): string | null {
  const surfaceKey = resolveMaterialKey(asString(specs.surface));
  if (surfaceKey && SURFACE_LABELS[surfaceKey]) return SURFACE_LABELS[surfaceKey];

  const faceMaterialKey = resolveMaterialKey(asString(specs.face_material));
  if (faceMaterialKey && SURFACE_LABELS[faceMaterialKey]) {
    return SURFACE_LABELS[faceMaterialKey];
  }

  if (specs.raw_carbon === true) return SURFACE_LABELS.raw_carbon;
  if (/\bgraphite\b/i.test(model)) return SURFACE_LABELS.graphite;
  if (/\bfiberglass\b/i.test(model)) return SURFACE_LABELS.fiberglass;
  if (/\bcarbon\b/i.test(model)) return SURFACE_LABELS.carbon_fiber;

  return null;
}

function storedDescriptionJa(specs: Gear["specs"]): string | null {
  const stored = asString(specs.description_ja);
  if (stored && looksJapanese(stored)) return stored;
  return null;
}

function resolveProfileDescription(
  input: PaddleProfileInput,
  profile: Omit<PaddleProfile, "description" | "highlights">,
): string {
  return storedDescriptionJa(input.specs) ?? buildGeneratedDescription(input, profile);
}

function buildHighlights(profile: Omit<PaddleProfile, "highlights">): string[] {
  const items: string[] = [];

  if (profile.playStyleLabel) {
    items.push(`プレースタイル: ${profile.playStyleLabel}`);
  }
  if (profile.generation) {
    items.push(`世代: ${profile.generation}`);
  }
  if (profile.shapeLabel) {
    items.push(`形状: ${profile.shapeLabel}`);
  }
  if (profile.thicknessLabel) {
    items.push(`コア厚: ${profile.thicknessLabel}`);
  }
  if (profile.surfaceLabel) {
    items.push(`フェイス: ${profile.surfaceLabel}`);
  }
  if (profile.coreLabel) {
    items.push(`コア: ${profile.coreLabel}`);
  }

  return items;
}

function buildGeneratedDescription(input: PaddleProfileInput, profile: Omit<PaddleProfile, "description" | "highlights">): string {
  const parts: string[] = [];
  const lead: string[] = [];

  if (profile.generation) {
    lead.push(`${profile.generation}の`);
  }
  if (profile.playStyleLabel) {
    lead.push(`${profile.playStyleLabel}モデル`);
  } else {
    lead.push("ピックルボールパドル");
  }

  parts.push(
    `${input.brand} ${input.model}は、${lead.join("")}です。`,
  );

  const specParts: string[] = [];
  if (profile.shapeLabel) specParts.push(`${profile.shapeLabel}形状`);
  if (profile.thicknessLabel) specParts.push(`${profile.thicknessLabel}コア`);
  if (specParts.length > 0) {
    parts.push(`${specParts.join("・")}を採用しています。`);
  }

  const materialParts: string[] = [];
  if (profile.surfaceLabel) materialParts.push(`${profile.surfaceLabel}フェイス`);
  if (profile.coreLabel) materialParts.push(`${profile.coreLabel}コア`);
  if (materialParts.length > 0) {
    parts.push(`${materialParts.join("と")}の組み合わせです。`);
  }

  if (profile.playStyle === "power") {
    parts.push("ドライブやスマッシュなど攻撃プレー向きの設計です。");
  } else if (profile.playStyle === "control") {
    parts.push("ディンクやブロックなど精密なボールコントロール向きの設計です。");
  } else if (profile.playStyle === "spin") {
    parts.push("スピン性能を重視した設計です。");
  } else if (profile.playStyle === "all_court") {
    parts.push("攻撃と守備のバランスを取りやすい設計です。");
  }

  return parts.join("");
}

export function buildPaddleProfile(input: PaddleProfileInput): PaddleProfile {
  const traits = getPaddleProfileTraits(input);
  const playStyle = traits.playStyle;
  const thickness = asNumber(input.specs.thickness_mm);
  const shape = asString(input.specs.shape);

  const base = {
    playStyle,
    playStyleLabel: playStyle ? PLAY_STYLE_LABELS[playStyle] : null,
    generation: traits.generationLabel,
    surfaceLabel: traits.surfaceLabel ?? formatSurfaceMaterialJa(input.specs, input.model),
    coreLabel: traits.coreLabel ?? formatCoreMaterialJa(input.specs, input.model),
    shapeLabel: shape ? formatShapeJa(shape) : null,
    thicknessLabel: thickness != null ? `${thickness}mm` : null,
  };

  const description = resolveProfileDescription(input, base);

  return {
    ...base,
    description,
    highlights: buildHighlights({ ...base, description: "" }),
  };
}

export function getProfileTagLabels(input: PaddleProfileInput): string[] {
  const profile = buildPaddleProfile(input);
  const tags: string[] = [];

  if (profile.playStyleLabel) tags.push(profile.playStyleLabel);
  if (profile.generation) tags.push(profile.generation);
  if (profile.surfaceLabel) tags.push(profile.surfaceLabel);
  if (profile.coreLabel && tags.length < 4) tags.push(profile.coreLabel);

  return tags.slice(0, 4);
}

export const JP_SPEC_LABELS: Record<string, string> = {
  thickness_mm: "コア厚",
  shape: "形状",
  weight_avg_oz: "平均重量",
  raw_carbon: "ローカーボン",
  surface: "フェイス素材",
  core: "コア素材",
  face_material: "面材",
  play_style: "プレースタイル",
  generation: "世代",
};

export function formatSpecValueJa(key: string, value: unknown): string {
  if (key === "shape") return formatShapeJa(String(value));
  if (key === "raw_carbon") return value ? "あり" : "なし";
  if (key === "thickness_mm") return `${value}mm`;
  if (key === "weight_avg_oz") return `${value} オンス`;
  if (key === "surface" || key === "core" || key === "face_material") {
    const materialKey = resolveMaterialKey(String(value));
    if (materialKey && SURFACE_LABELS[materialKey]) return SURFACE_LABELS[materialKey];
    if (materialKey && CORE_LABELS[materialKey]) return CORE_LABELS[materialKey];
    if (key === "core") return CORE_LABELS.polymer_honeycomb;
    return "—";
  }
  if (key === "play_style" && typeof value === "string") {
    const style = value as PlayStyle;
    return PLAY_STYLE_LABELS[style] ?? value;
  }
  return String(value);
}
