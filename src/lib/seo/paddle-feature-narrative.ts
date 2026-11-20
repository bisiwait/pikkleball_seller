import {
  buildPaddleProfile,
  type PaddleProfileInput,
} from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export interface PaddleFeatureNarrative {
  paragraphs: string[];
}

/** Spec-driven copy for product pages — no reviews, no performance guarantees. */
export function buildPaddleFeatureNarrative(
  input: PaddleProfileInput,
  market: SiteMarket = "jp",
): PaddleFeatureNarrative {
  if (market !== "jp") {
    return { paragraphs: [buildPaddleProfile(input, market).description] };
  }

  const profile = buildPaddleProfile(input, market);
  const thickness = asNumber(input.specs.thickness_mm);
  const weightOz = asNumber(input.specs.weight_avg_oz);
  const paragraphs: string[] = [];

  const openingParts: string[] = [];
  if (profile.generation) openingParts.push(profile.generation);
  if (profile.playStyleLabel) {
    openingParts.push(profile.playStyleLabel.replace(/（.+）/, ""));
  }
  const opening =
    openingParts.length > 0
      ? `${input.brand} ${input.model}は、${openingParts.join("・")}の位置づけで、カタログ上のスペックから読み取れる特徴をまとめています。`
      : `${input.brand} ${input.model}のスペック情報から、形・素材・厚みの組み合わせを整理しました。`;
  paragraphs.push(opening);

  if (thickness != null) {
    if (thickness >= 17) {
      paragraphs.push(
        `コア厚は${thickness}mmと厚めで、面のたわみを抑えめにしやすい構成です。ドライブやパンチなど力強いボールを打ち出したいプレーとの相性が考えられます。`,
      );
    } else if (thickness >= 15.5 && thickness < 17) {
      paragraphs.push(
        `コア厚${thickness}mmは中厚タイプで、飛びとボール置きの調整のバランスを取りやすい厚みとしてよく選ばれます。`,
      );
    } else if (thickness > 0) {
      paragraphs.push(
        `コア厚${thickness}mmと比較的薄めで、フェイスの反応が出やすい設計になりやすいです。ディンクやブロックなど、ボールを止めてコースを作るプレー向きのスペックです。`,
      );
    }
  }

  if (profile.shapeLabel) {
    const shapeNote =
      input.specs.shape === "elongated"
        ? "リーチを確保しやすく、ツーバウンド付近のボールに届きやすい形状です。"
        : input.specs.shape === "widebody"
          ? "フェイス面積が広めで、ミスショットを減らしやすい形状として分類されます。"
          : "標準的なバランス型のシルエットです。";
    paragraphs.push(`形状は${profile.shapeLabel}。${shapeNote}`);
  }

  if (weightOz != null) {
    if (weightOz <= 7.6) {
      paragraphs.push(
        `平均重量は約${weightOz}オンスと軽めで、素振りや切り返しの負担を抑えやすいスペックです。`,
      );
    } else if (weightOz >= 8.3) {
      paragraphs.push(
        `平均重量は約${weightOz}オンスとやや重めで、ヘッドの慣性を活かしたスイングを組み立てやすい部類です。`,
      );
    } else {
      paragraphs.push(
        `平均重量は約${weightOz}オンスで、多くのプレーヤーが扱いやすい中量帯に位置します。`,
      );
    }
  }

  const materialParts: string[] = [];
  if (profile.surfaceLabel) {
    materialParts.push(`フェイスは${profile.surfaceLabel}`);
  }
  if (profile.coreLabel) {
    materialParts.push(`コアは${profile.coreLabel}`);
  }
  if (materialParts.length > 0) {
    paragraphs.push(
      `${materialParts.join("、")}。素材表記に基づく構成で、店舗ページの最新仕様と照合して選ぶことをおすすめします。`,
    );
  }

  if (profile.playStyle === "power") {
    paragraphs.push(
      "プレースタイル分類ではパワー寄りとして整理されています。攻撃的なラリーで主導権を取りたい方向けのモデル名・スペックの組み合わせです。",
    );
  } else if (profile.playStyle === "control") {
    paragraphs.push(
      "プレースタイル分類ではコントロール寄りです。ネット前での置きやトランジションでボールを正確に扱いたい場合に検討されやすいスペックです。",
    );
  } else if (profile.playStyle === "spin") {
    paragraphs.push(
      "モデル名・スペックからスピン重視のラインに分類されています。スライスやトップスピンを意識するプレーと組み合わせて比較してください。",
    );
  } else if (profile.playStyle === "all_court") {
    paragraphs.push(
      "オールラウンド寄りの分類で、シングルス・ダブルスを問わず幅広い役割で使われやすいスペックです。",
    );
  }

  return { paragraphs: dedupeParagraphs(paragraphs) };
}

function dedupeParagraphs(paragraphs: string[]): string[] {
  const seen = new Set<string>();
  return paragraphs.filter((p) => {
    if (seen.has(p)) return false;
    seen.add(p);
    return true;
  });
}