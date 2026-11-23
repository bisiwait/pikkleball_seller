import { formatPrice, formatShapeJa } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { PaddleProfile } from "@/lib/catalog/paddle-specs";
import type { GearWithPrices } from "@/types/gear";

interface VsSide {
  gear: GearWithPrices;
  profile: PaddleProfile;
  price: number | null;
}

function thicknessMm(specs: Record<string, unknown> | null | undefined): number | null {
  const raw = specs?.thickness_mm;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

/** Factual diff lines from structured data only — no performance claims. */
export function buildJpVsSummary(left: VsSide, right: VsSide): string[] {
  const lines: string[] = [];
  const nameL = japanFacingName(left.gear.brand, left.gear.model);
  const nameR = japanFacingName(right.gear.brand, right.gear.model);

  if (left.profile.playStyleLabel && right.profile.playStyleLabel) {
    if (left.profile.playStyleLabel === right.profile.playStyleLabel) {
      lines.push(
        `スペック上の区分はどちらも「${left.profile.playStyleLabel}」です。`,
      );
    } else {
      lines.push(
        `スペック上の区分は${nameL}が「${left.profile.playStyleLabel}」、${nameR}が「${right.profile.playStyleLabel}」です。`,
      );
    }
  }

  const thickL = thicknessMm(left.gear.specs);
  const thickR = thicknessMm(right.gear.specs);
  if (thickL != null && thickR != null) {
    if (thickL !== thickR) {
      lines.push(`コア厚は${nameL}が${thickL}mm、${nameR}が${thickR}mmです。`);
    } else {
      lines.push(`コア厚はどちらも${thickL}mmです。`);
    }
  } else if (thickL != null || thickR != null) {
    const side = thickL != null ? nameL : nameR;
    const val = thickL ?? thickR;
    lines.push(`コア厚のデータがあるのは${side}（${val}mm）のみです。`);
  }

  const shapeL =
    left.profile.shapeLabel ??
    (left.gear.specs?.shape
      ? formatShapeJa(String(left.gear.specs.shape))
      : null);
  const shapeR =
    right.profile.shapeLabel ??
    (right.gear.specs?.shape
      ? formatShapeJa(String(right.gear.specs.shape))
      : null);
  if (shapeL && shapeR) {
    if (shapeL !== shapeR) {
      lines.push(`形状は${nameL}が${shapeL}、${nameR}が${shapeR}です。`);
    } else {
      lines.push(`形状はどちらも${shapeL}です。`);
    }
  }

  if (left.price != null && right.price != null) {
    const diff = Math.abs(left.price - right.price);
    const cheaper =
      left.price < right.price
        ? nameL
        : right.price < left.price
          ? nameR
          : null;
    lines.push(
      `記載している最安値は${nameL}が${formatPrice(left.price, "JPY")}、${nameR}が${formatPrice(right.price, "JPY")}です（差額${formatPrice(diff, "JPY")}）。`,
    );
    if (cheaper) {
      lines.push(`現時点のデータでは${cheaper}の方が数値上は安くなっています。`);
    }
  }

  return lines;
}