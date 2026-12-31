import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaddleDiagnosisClient } from "@/components/diagnosis/paddle-diagnosis-client";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  if (market !== "jp") return {};
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/diagnosis`;
  const title = "パドル診断 — 6つの質問でおすすめモデル";
  const description =
    "レベル・プレー傾向・予算から、国内ショップで価格があるピックルボールパドルを3本ご提案。コントロール／パワー／バランスタイプの目安付き。";
  const ogImagePath = "/pickleball/diagnosis/opengraph-image";
  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      images: [
        {
          url: ogImagePath,
          width: 1200,
          height: 630,
          alt: "パドル診断 — 6つの質問で、あなたに合う3本",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImagePath],
    },
  };
}

export default async function PaddleDiagnosisPage() {
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const sharePageUrl = `${origin}/pickleball/diagnosis`;
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-5 sm:py-8">
      <p className="text-sm font-medium text-teal-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
        <span className="text-zinc-400"> · </span>
        <Link href="/pickleball/guide" className="hover:underline">
          ガイド
        </Link>
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
        パドル診断
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        6つの質問に答えると、今楽天・Amazonで価格があるモデルから3本を選びます。
      </p>

      <div className="mt-4">
        <PaddleDiagnosisClient sharePageUrl={sharePageUrl} />
      </div>
    </div>
  );
}