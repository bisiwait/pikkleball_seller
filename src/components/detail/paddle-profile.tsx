import type { ReactNode } from "react";
import {
  buildPaddleProfile,
  type PaddleProfileInput,
} from "@/lib/catalog/paddle-specs";
import type { SiteMarket } from "@/lib/market/types";

interface PaddleProfileProps {
  brand: string;
  model: string;
  specs: PaddleProfileInput["specs"];
  siteMarket?: SiteMarket;
}

const COPY = {
  jp: {
    title: "パドルの特徴",
    disclaimer:
      "モデル名・スペック情報から自動生成しています。購入前に各ショップの最新情報もご確認ください。",
  },
  intl: {
    title: "Paddle Profile",
    disclaimer:
      "Generated from model name and spec data. Confirm details on each retailer before buying.",
  },
} as const;

export function PaddleProfile({
  brand,
  model,
  specs,
  siteMarket = "intl",
}: PaddleProfileProps) {
  const profile = buildPaddleProfile({ brand, model, specs }, siteMarket);
  const copy = COPY[siteMarket];

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-4 py-3">
        <h2 className="text-sm font-semibold text-zinc-900">{copy.title}</h2>
      </div>

      <div className="space-y-4 px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {profile.playStyleLabel && (
            <ProfileBadge tone="emerald">{profile.playStyleLabel}</ProfileBadge>
          )}
          {profile.generation && (
            <ProfileBadge tone="blue">{profile.generation}</ProfileBadge>
          )}
          {profile.surfaceLabel && (
            <ProfileBadge tone="zinc">{profile.surfaceLabel}</ProfileBadge>
          )}
          {profile.coreLabel && (
            <ProfileBadge tone="zinc">{profile.coreLabel}</ProfileBadge>
          )}
        </div>

        <p className="text-sm leading-7 text-zinc-700">{profile.description}</p>

        {profile.highlights.length > 0 && (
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
        )}

        <p className="text-xs text-zinc-400">{copy.disclaimer}</p>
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
  const styles = {
    emerald: "bg-emerald-50 text-emerald-800 ring-emerald-100",
    blue: "bg-sky-50 text-sky-800 ring-sky-100",
    zinc: "bg-zinc-100 text-zinc-700 ring-zinc-200",
  }[tone];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${styles}`}
    >
      {children}
    </span>
  );
}
