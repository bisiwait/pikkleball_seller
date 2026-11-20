import type { ReactNode } from "react";
import {
  buildPaddleProfile,
  type PaddleProfileInput,
} from "@/lib/catalog/paddle-specs";
import { buildPaddleFeatureNarrative } from "@/lib/seo/paddle-feature-narrative";
import type { SiteMarket } from "@/lib/market/types";

interface PaddleFeatureSectionProps {
  brand: string;
  model: string;
  specs: PaddleProfileInput["specs"];
  siteMarket?: SiteMarket;
}

export function PaddleFeatureSection({
  brand,
  model,
  specs,
  siteMarket = "intl",
}: PaddleFeatureSectionProps) {
  const profile = buildPaddleProfile({ brand, model, specs }, siteMarket);
  const narrative = buildPaddleFeatureNarrative(
    { brand, model, specs },
    siteMarket,
  );
  const isJapan = siteMarket === "jp";

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-zinc-900">
          {isJapan ? "このパドルの特徴" : "About this paddle"}
        </h2>
      </div>

      <div className="space-y-4 px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {profile.playStyleLabel ? (
            <ProfileBadge tone="emerald">{profile.playStyleLabel}</ProfileBadge>
          ) : null}
          {profile.generation ? (
            <ProfileBadge tone="blue">{profile.generation}</ProfileBadge>
          ) : null}
          {profile.shapeLabel ? (
            <ProfileBadge tone="zinc">{profile.shapeLabel}</ProfileBadge>
          ) : null}
          {profile.thicknessLabel ? (
            <ProfileBadge tone="zinc">{profile.thicknessLabel}</ProfileBadge>
          ) : null}
          {profile.surfaceLabel ? (
            <ProfileBadge tone="zinc">{profile.surfaceLabel}</ProfileBadge>
          ) : null}
        </div>

        <div className="space-y-3 text-sm leading-7 text-zinc-700">
          {narrative.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}
        </div>

        {profile.highlights.length > 0 ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {profile.highlights.map((item) => (
              <li
                key={item}
                className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="text-xs text-zinc-400">
          {isJapan
            ? "掲載内容はモデル名・スペックデータから自動生成しています。打球感や効果の保証ではありません。購入前に各ショップの最新情報をご確認ください。"
            : "Generated from model name and spec data — not a performance guarantee. Confirm details on each retailer before buying."}
        </p>
      </div>
    </section>
  );
}

function ProfileBadge({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "emerald" | "blue" | "zinc";
}) {
  const toneClass =
    tone === "emerald"
      ? "bg-emerald-50 text-emerald-800"
      : tone === "blue"
        ? "bg-sky-50 text-sky-800"
        : "bg-zinc-100 text-zinc-700";
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}