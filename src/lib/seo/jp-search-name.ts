/** Longer phrases first so "Ben Johns" is not split into leftover English. */
const REPLACEMENTS: ReadonlyArray<[RegExp, string]> = [
  [/\bpickleball paddle\b/gi, ""],
  [/\bsimone jardim\b/gi, "シモン・ジャーディム"],
  [/\bben johns\b/gi, "ベン・ジョンズ"],
  [/\bcollin johns\b/gi, "コリン・ジョンズ"],
  [/\bblack diamond\b/gi, "ブラックダイヤモンド"],
  [/\bsix zero\b/gi, "シックスゼロ"],
  [/\bblucore\b/gi, "ブルーコア"],
  [/\bhyperion\b/gi, "ハイパーイオン"],
  [/\bperseus\b/gi, "ペルセウス"],
  [/\bscorpeus\b/gi, "スコーピアス"],
  [/\bagassi\b/gi, "アガシ"],
  [/\bmagnus\b/gi, "マグナス"],
  [/\bwarrior\b/gi, "ウォーリアー"],
  [/\bselkirk\b/gi, "セルカーク"],
  [/\bpaddletek\b/gi, "パドルテック"],
  [/\bgearbox\b/gi, "ギアボックス"],
  [/\bdiadem\b/gi, "ダイアデム"],
  [/\bwilson\b/gi, "ウィルソン"],
  [/\bjoola\b/gi, "ヨーラ"],
  [/\bhead\b/gi, "ヘッド"],
  [/\bvesper\b/gi, "ヴェスパー"],
  [/\binfinity\b/gi, "インフィニティ"],
  [/\bextreme\b/gi, "エクストリーム"],
  [/\bradical\b/gi, "ラジカル"],
  [/\bquartz\b/gi, "クォーツ"],
  [/\bicon\b/gi, "アイコン"],
  [/\btour\b/gi, "ツアー"],
  [/\bbantam\b/gi, "バンタム"],
  [/\bphoenix\b/gi, "フェニックス"],
  [/\btempest\b/gi, "テンペスト"],
  [/\bsapphire\b/gi, "サファイア"],
  [/\bruby\b/gi, "ルビー"],
  [/\bcoral\b/gi, "コーラル"],
  [/\bvision\b/gi, "ビジョン"],
  [/\bcontrol\b/gi, "コントロール"],
  [/\bpower\b/gi, "パワー"],
  [/\bhybrid\b/gi, "ハイブリッド"],
  [/\belongated\b/gi, "エロンゲーテッド"],
  [/\bwidebody\b/gi, "ワイドボディ"],
  [/\blightweight\b/gi, "ライトウェイト"],
  [/\bheat\b/gi, "ヒート"],
  [/\bedge\b/gi, "エッジ"],
  [/\bpro\b/gi, "プロ"],
  [/\bpaddle\b/gi, "パドル"],
];

/** Visible title on the Japan site. English model stays when no katakana maps. */
export function japanFacingName(brand: string, model: string): string {
  return japaneseSearchName(brand, model) ?? model;
}

/** Katakana query string Japanese shoppers type. Returns null when nothing maps. */
export function japaneseSearchName(brand: string, model: string): string | null {
  let text = `${brand} ${model}`;
  for (const [pattern, replacement] of REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  text = text.replace(/\s+/g, " ").trim();
  if (!/[\u30a0-\u30ff]/.test(text)) return null;
  return text;
}
