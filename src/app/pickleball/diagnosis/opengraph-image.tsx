import { buildDiagnosisOgImage } from "@/lib/share/site-og";

export const alt =
  "パドル診断 — 6つの質問で、あなたに合うピックルボールパドル3本を提案";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return buildDiagnosisOgImage();
}