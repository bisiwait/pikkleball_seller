import { formatShape, formatShapeJa } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import type { Gear } from "@/types/gear";

export type PlayStyle = "power" | "control" | "all_court" | "spin";

export const PLAY_STYLE_OPTIONS_JP: { value: PlayStyle; label: string }[] = [
  { value: "power", label: "パワー（攻撃型）" },
  { value: "control", label: "コントロール（守備・精密型）" },
  { value: "all_court", label: "オールラウンド" },
  { value: "spin", label: "スピン重視" },
];

export const PLAY_STYLE_OPTIONS_INTL: { value: PlayStyle; label: string }[] = [
  { value: "power", label: "Power" },
  { value: "control", label: "Control" },
  { value: "all_court", label: "All-Court" },
  { value: "spin", label: "Spin" },
];

export const GENERATION_OPTIONS_JP: { value: string; label: string }[] = [
  { value: "gen5", label: "第5世代" },
  { value: "gen4", label: "第4世代" },
  { value: "gen3", label: "第3世代" },
  { value: "gen2", label: "第2世代" },
  { value: "gen1", label: "第1世代" },
];

export const GENERATION_OPTIONS_INTL: { value: string; label: string }[] = [
  { value: "gen5", label: "Gen 5" },
  { value: "gen4", label: "Gen 4" },
  { value: "gen3", label: "Gen 3" },
  { value: "gen2", label: "Gen 2" },
  { value: "gen1", label: "Gen 1" },
];

export const SURFACE_FILTER_OPTIONS_JP: { value: string; label: string }[] = [
  { value: "raw_carbon", label: "ローカーボン" },
  { value: "carbon_fiber", label: "カーボン繊維" },
  { value: "toray_t700", label: "東レ T700 カーボン" },
  { value: "graphite", label: "グラファイト" },
  { value: "fiberglass", label: "ガラス繊維" },
  { value: "kevlar", label: "ケブラ" },
  { value: "composite", label: "コンポジット" },
];

export const SURFACE_FILTER_OPTIONS_INTL: { value: string; label: string }[] = [
  { value: "raw_carbon", label: "Raw Carbon" },
  { value: "carbon_fiber", label: "Carbon Fiber" },
  { value: "toray_t700", label: "Toray T700 Carbon" },
  { value: "graphite", label: "Graphite" },
  { value: "fiberglass", label: "Fiberglass" },
  { value: "kevlar", label: "Kevlar" },
  { value: "composite", label: "Composite" },
];

export const CORE_FILTER_OPTIONS_JP: { value: string; label: string }[] = [
  { value: "polymer_honeycomb", label: "ポリマーハニカム" },
  { value: "honeyfoam", label: "ハニフォーム" },
  { value: "honeycomb", label: "ハニカム" },
  { value: "nomex", label: "ノメックスハニカム" },
];

export const CORE_FILTER_OPTIONS_INTL: { value: string; label: string }[] = [
  { value: "polymer_honeycomb", label: "Polymer Honeycomb" },
  { value: "honeyfoam", label: "Honeyfoam" },
  { value: "honeycomb", label: "Honeycomb" },
  { value: "nomex", label: "Nomex Honeycomb" },
];

/** @deprecated Use getPlayStyleOptions(market) */
export const PLAY_STYLE_OPTIONS = PLAY_STYLE_OPTIONS_JP;
/** @deprecated Use getGenerationOptions(market) */
export const GENERATION_OPTIONS = GENERATION_OPTIONS_JP;
/** @deprecated Use getSurfaceFilterOptions(market) */
export const SURFACE_FILTER_OPTIONS = SURFACE_FILTER_OPTIONS_JP;
/** @deprecated Use getCoreFilterOptions(market) */
export const CORE_FILTER_OPTIONS = CORE_FILTER_OPTIONS_JP;

export function getPlayStyleOptions(market: SiteMarket) {
  return market === "jp" ? PLAY_STYLE_OPTIONS_JP : PLAY_STYLE_OPTIONS_INTL;
}

export function getGenerationOptions(market: SiteMarket) {
  return market === "jp" ? GENERATION_OPTIONS_JP : GENERATION_OPTIONS_INTL;
}

export function getSurfaceFilterOptions(market: SiteMarket) {
  return market === "jp" ? SURFACE_FILTER_OPTIONS_JP : SURFACE_FILTER_OPTIONS_INTL;
}

export function getCoreFilterOptions(market: SiteMarket) {
  return market === "jp" ? CORE_FILTER_OPTIONS_JP : CORE_FILTER_OPTIONS_INTL;
}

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

const PLAY_STYLE_LABELS_JP: Record<PlayStyle, string> = Object.fromEntries(
  PLAY_STYLE_OPTIONS_JP.map((option) => [option.value, option.label]),
) as Record<PlayStyle, string>;

const PLAY_STYLE_LABELS_INTL: Record<PlayStyle, string> = Object.fromEntries(
  PLAY_STYLE_OPTIONS_INTL.map((option) => [option.value, option.label]),
) as Record<PlayStyle, string>;

const CORE_LABELS_JP: Record<string, string> = {
  polymer_honeycomb: "ポリマーハニカム",
  honeycomb: "ハニカム",
  honeyfoam: "ハニフォーム",
  foam: "フォーム",
  nomex: "ノメックスハニカム",
};

const CORE_LABELS_INTL: Record<string, string> = {
  polymer_honeycomb: "Polymer Honeycomb",
  honeycomb: "Honeycomb",
  honeyfoam: "Honeyfoam",
  foam: "Foam",
  nomex: "Nomex Honeycomb",
};

const SURFACE_LABELS_JP: Record<string, string> = {
  raw_carbon: "ローカーボン",
  carbon_fiber: "カーボン繊維",
  toray_t700: "東レ T700 カーボン",
  fiberglass: "ガラス繊維（ファイバーグラス）",
  kevlar: "ケブラ",
  aramid: "アラミド",
  graphite: "グラファイト",
  composite: "コンポジット",
};

const SURFACE_LABELS_INTL: Record<string, string> = {
  raw_carbon: "Raw Carbon",
  carbon_fiber: "Carbon Fiber",
  toray_t700: "Toray T700 Carbon",
  fiberglass: "Fiberglass",
  kevlar: "Kevlar",
  aramid: "Aramid",
  graphite: "Graphite",
  composite: "Composite",
};

function getPlayStyleLabels(market: SiteMarket): Record<PlayStyle, string> {
  return market === "jp" ? PLAY_STYLE_LABELS_JP : PLAY_STYLE_LABELS_INTL;
}

function getCoreLabels(market: SiteMarket): Record<string, string> {
  return market === "jp" ? CORE_LABELS_JP : CORE_LABELS_INTL;
}

function getSurfaceLabels(market: SiteMarket): Record<string, string> {
  return market === "jp" ? SURFACE_LABELS_JP : SURFACE_LABELS_INTL;
}

function formatShapeLabel(shape: string, market: SiteMarket): string {
  return market === "jp" ? formatShapeJa(shape) : formatShape(shape);
}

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
  if (CORE_LABELS_JP[normalized] || SURFACE_LABELS_JP[normalized]) return normalized;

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

export function inferGeneration(
  model: string,
  brand: string,
  market: SiteMarket = "jp",
): string | null {
  const key = inferGenerationKey(model, brand);
  if (!key) return null;
  return getGenerationOptions(market).find((option) => option.value === key)?.label ?? null;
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
  const surfaceLabels = SURFACE_LABELS_JP;
  const surfaceKey = resolveMaterialKey(asString(specs.surface));
  if (surfaceKey && surfaceLabels[surfaceKey]) return surfaceKey;

  const faceMaterialKey = resolveMaterialKey(asString(specs.face_material));
  if (faceMaterialKey && surfaceLabels[faceMaterialKey]) return faceMaterialKey;

  if (specs.raw_carbon === true) return "raw_carbon";
  if (/\bgraphite\b/i.test(model)) return "graphite";
  if (/\bfiberglass\b/i.test(model)) return "fiberglass";
  if (/\bcarbon\b/i.test(model)) return "carbon_fiber";

  return null;
}

export function inferCoreKey(specs: Gear["specs"], model: string): string | null {
  const coreKey = resolveMaterialKey(asString(specs.core));
  if (coreKey && CORE_LABELS_JP[coreKey]) return coreKey;
  if (/\bhoneyfoam\b/i.test(model)) return "honeyfoam";
  return "polymer_honeycomb";
}

export function getPaddleProfileTraits(
  input: PaddleProfileInput,
  market: SiteMarket = "jp",
): PaddleProfileTraits {
  const playStyle = inferPlayStyle(input);
  const generationKey = inferGenerationKey(input.model, input.brand);
  const surfaceKey = inferSurfaceKey(input.specs, input.model);
  const coreKey = inferCoreKey(input.specs, input.model);
  const surfaceLabels = getSurfaceLabels(market);
  const coreLabels = getCoreLabels(market);

  return {
    playStyle,
    generationKey,
    generationLabel: generationKey
      ? (getGenerationOptions(market).find((option) => option.value === generationKey)
          ?.label ?? null)
      : null,
    surfaceKey,
    surfaceLabel: surfaceKey ? (surfaceLabels[surfaceKey] ?? null) : null,
    coreKey,
    coreLabel: coreKey ? (coreLabels[coreKey] ?? null) : null,
  };
}

export function gearMatchesQuery(
  input: PaddleProfileInput,
  query: string,
  market: SiteMarket = "jp",
): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const profile = buildPaddleProfile(input, market);
  const traits = getPaddleProfileTraits(input, market);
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

export function formatCoreMaterial(
  specs: Gear["specs"],
  model: string,
  market: SiteMarket = "jp",
): string | null {
  const coreLabels = getCoreLabels(market);
  const coreKey = resolveMaterialKey(asString(specs.core));
  if (coreKey && coreLabels[coreKey]) return coreLabels[coreKey];

  if (/\bhoneyfoam\b/i.test(model)) return coreLabels.honeyfoam;
  if (/\bpolymer\b/i.test(model) || /\bhoneycomb\b/i.test(model)) {
    return coreLabels.polymer_honeycomb;
  }

  return coreLabels.polymer_honeycomb;
}

/** @deprecated Use formatCoreMaterial(specs, model, market) */
export function formatCoreMaterialJa(
  specs: Gear["specs"],
  model: string,
): string | null {
  return formatCoreMaterial(specs, model, "jp");
}

export function formatSurfaceMaterial(
  specs: Gear["specs"],
  model: string,
  market: SiteMarket = "jp",
): string | null {
  const surfaceLabels = getSurfaceLabels(market);
  const surfaceKey = resolveMaterialKey(asString(specs.surface));
  if (surfaceKey && surfaceLabels[surfaceKey]) return surfaceLabels[surfaceKey];

  const faceMaterialKey = resolveMaterialKey(asString(specs.face_material));
  if (faceMaterialKey && surfaceLabels[faceMaterialKey]) {
    return surfaceLabels[faceMaterialKey];
  }

  if (specs.raw_carbon === true) return surfaceLabels.raw_carbon;
  if (/\bgraphite\b/i.test(model)) return surfaceLabels.graphite;
  if (/\bfiberglass\b/i.test(model)) return surfaceLabels.fiberglass;
  if (/\bcarbon\b/i.test(model)) return surfaceLabels.carbon_fiber;

  return null;
}

/** @deprecated Use formatSurfaceMaterial(specs, model, market) */
export function formatSurfaceMaterialJa(
  specs: Gear["specs"],
  model: string,
): string | null {
  return formatSurfaceMaterial(specs, model, "jp");
}

function storedDescriptionJa(specs: Gear["specs"]): string | null {
  const stored = asString(specs.description_ja);
  if (stored && looksJapanese(stored)) return stored;
  return null;
}

function storedDescriptionIntl(specs: Gear["specs"]): string | null {
  return asString(specs.product_description) ?? asString(specs.description);
}

function resolveProfileDescription(
  input: PaddleProfileInput,
  profile: Omit<PaddleProfile, "description" | "highlights">,
  market: SiteMarket,
): string {
  if (market === "jp") {
    return storedDescriptionJa(input.specs) ?? buildGeneratedDescription(input, profile, market);
  }
  return storedDescriptionIntl(input.specs) ?? buildGeneratedDescription(input, profile, market);
}

function buildHighlights(
  profile: Omit<PaddleProfile, "highlights">,
  market: SiteMarket,
): string[] {
  const items: string[] = [];
  const labels =
    market === "jp"
      ? {
          playStyle: "プレースタイル",
          generation: "世代",
          shape: "形状",
          thickness: "コア厚",
          surface: "フェイス",
          core: "コア",
        }
      : {
          playStyle: "Play style",
          generation: "Generation",
          shape: "Shape",
          thickness: "Core thickness",
          surface: "Face",
          core: "Core",
        };

  if (profile.playStyleLabel) {
    items.push(`${labels.playStyle}: ${profile.playStyleLabel}`);
  }
  if (profile.generation) {
    items.push(`${labels.generation}: ${profile.generation}`);
  }
  if (profile.shapeLabel) {
    items.push(`${labels.shape}: ${profile.shapeLabel}`);
  }
  if (profile.thicknessLabel) {
    items.push(`${labels.thickness}: ${profile.thicknessLabel}`);
  }
  if (profile.surfaceLabel) {
    items.push(`${labels.surface}: ${profile.surfaceLabel}`);
  }
  if (profile.coreLabel) {
    items.push(`${labels.core}: ${profile.coreLabel}`);
  }

  return items;
}

function buildGeneratedDescription(
  input: PaddleProfileInput,
  profile: Omit<PaddleProfile, "description" | "highlights">,
  market: SiteMarket,
): string {
  if (market === "intl") {
    const parts: string[] = [];
    const descriptor = [
      profile.generation,
      profile.playStyleLabel ? `${profile.playStyleLabel} paddle` : "pickleball paddle",
    ]
      .filter(Boolean)
      .join(" ");

    parts.push(`The ${input.brand} ${input.model} is a ${descriptor}.`);

    const specParts: string[] = [];
    if (profile.shapeLabel) specParts.push(`${profile.shapeLabel} shape`);
    if (profile.thicknessLabel) specParts.push(`${profile.thicknessLabel} core`);
    if (specParts.length > 0) {
      parts.push(`It features a ${specParts.join(" and ")}.`);
    }

    const materialParts: string[] = [];
    if (profile.surfaceLabel) materialParts.push(`${profile.surfaceLabel} face`);
    if (profile.coreLabel) materialParts.push(`${profile.coreLabel} core`);
    if (materialParts.length > 0) {
      parts.push(`Built with ${materialParts.join(" and ")}.`);
    }

    if (profile.playStyle === "power") {
      parts.push("Designed for aggressive drives, smashes, and offensive play.");
    } else if (profile.playStyle === "control") {
      parts.push("Built for precise dinks, blocks, and defensive control.");
    } else if (profile.playStyle === "spin") {
      parts.push("Tuned for players who prioritize spin generation.");
    } else if (profile.playStyle === "all_court") {
      parts.push("Balanced for both attacking and defensive play.");
    }

    return parts.join(" ");
  }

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

  parts.push(`${input.brand} ${input.model}は、${lead.join("")}です。`);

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

export function buildPaddleProfile(
  input: PaddleProfileInput,
  market: SiteMarket = "jp",
): PaddleProfile {
  const traits = getPaddleProfileTraits(input, market);
  const playStyle = traits.playStyle;
  const playStyleLabels = getPlayStyleLabels(market);
  const thickness = asNumber(input.specs.thickness_mm);
  const shape = asString(input.specs.shape);

  const base = {
    playStyle,
    playStyleLabel: playStyle ? playStyleLabels[playStyle] : null,
    generation: traits.generationLabel,
    surfaceLabel:
      traits.surfaceLabel ?? formatSurfaceMaterial(input.specs, input.model, market),
    coreLabel: traits.coreLabel ?? formatCoreMaterial(input.specs, input.model, market),
    shapeLabel: shape ? formatShapeLabel(shape, market) : null,
    thicknessLabel: thickness != null ? `${thickness}mm` : null,
  };

  const description = resolveProfileDescription(input, base, market);

  return {
    ...base,
    description,
    highlights: buildHighlights({ ...base, description: "" }, market),
  };
}

export function getProfileTagLabels(
  input: PaddleProfileInput,
  market: SiteMarket = "jp",
): string[] {
  const profile = buildPaddleProfile(input, market);
  const tags: string[] = [];

  if (profile.playStyleLabel) tags.push(profile.playStyleLabel);
  if (profile.generation) tags.push(profile.generation);
  if (profile.surfaceLabel) tags.push(profile.surfaceLabel);
  if (profile.coreLabel && tags.length < 4) tags.push(profile.coreLabel);

  return tags.slice(0, 4);
}

export const SPEC_LABELS_INTL: Record<string, string> = {
  thickness_mm: "Core Thickness",
  shape: "Shape",
  weight_avg_oz: "Avg. Weight",
  raw_carbon: "Raw Carbon",
  surface: "Surface",
  core: "Core Material",
  play_style: "Play Style",
  generation: "Generation",
};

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

export function formatSpecValue(
  key: string,
  value: unknown,
  market: SiteMarket = "intl",
): string {
  if (market === "jp") return formatSpecValueJa(key, value);

  if (key === "shape") return formatShape(String(value));
  if (key === "raw_carbon") return value ? "Yes" : "No";
  if (key === "thickness_mm") return `${value}mm`;
  if (key === "weight_avg_oz") return `${value} oz`;
  if (key === "surface" || key === "core" || key === "face_material") {
    const materialKey = resolveMaterialKey(String(value));
    const surfaceLabels = getSurfaceLabels("intl");
    const coreLabels = getCoreLabels("intl");
    if (materialKey && surfaceLabels[materialKey]) return surfaceLabels[materialKey];
    if (materialKey && coreLabels[materialKey]) return coreLabels[materialKey];
    if (key === "core") return coreLabels.polymer_honeycomb;
    return String(value).replace(/_/g, " ");
  }
  if (key === "play_style" && typeof value === "string") {
    const style = value as PlayStyle;
    return PLAY_STYLE_LABELS_INTL[style] ?? value;
  }
  return String(value);
}

export function formatSpecValueJa(key: string, value: unknown): string {
  if (key === "shape") return formatShapeJa(String(value));
  if (key === "raw_carbon") return value ? "あり" : "なし";
  if (key === "thickness_mm") return `${value}mm`;
  if (key === "weight_avg_oz") return `${value} オンス`;
  if (key === "surface" || key === "core" || key === "face_material") {
    const materialKey = resolveMaterialKey(String(value));
    if (materialKey && SURFACE_LABELS_JP[materialKey]) {
      return SURFACE_LABELS_JP[materialKey];
    }
    if (materialKey && CORE_LABELS_JP[materialKey]) return CORE_LABELS_JP[materialKey];
    if (key === "core") return CORE_LABELS_JP.polymer_honeycomb;
    return "—";
  }
  if (key === "play_style" && typeof value === "string") {
    const style = value as PlayStyle;
    return PLAY_STYLE_LABELS_JP[style] ?? value;
  }
  return String(value);
}
