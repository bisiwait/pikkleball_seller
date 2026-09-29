import { getMarketPublicUrl } from "@/lib/market/config";

export function buildWebSiteJsonLd(origin: string): object {
  const catalogUrl = `${origin}/pickleball`;

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PBprice JP",
    alternateName: "PBprice ピックルボール",
    url: origin,
    inLanguage: "ja-JP",
    description:
      "ピックルボールパドルの国内価格比較。Amazon.co.jp・楽天市場の最安値・スペック比較。",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${catalogUrl}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildFaqJsonLd(origin: string): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "ピックルボールパドルの最安値はどこで比較できますか？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "PBprice JP（jp.pbprice.com）では、Amazon.co.jp・楽天市場など国内ショップの価格とスペックを一覧で比較できます。",
        },
      },
      {
        "@type": "Question",
        name: "表示されている価格は確定価格ですか？",
        acceptedAnswer: {
          "@type": "Answer",
          text: "各ショップの情報に基づく目安です。ポイント還元や送料は購入前に各店舗で最新情報をご確認ください。",
        },
      },
      {
        "@type": "Question",
        name: "セール情報はどこで見られますか？",
        acceptedAnswer: {
          "@type": "Answer",
          text: `${origin}/pickleball/deals にセール・値下げの目安一覧があります。RSS（/feed/deals.xml）でも配信しています。`,
        },
      },
    ],
  };
}

export function getJpSiteOrigin(): string {
  return getMarketPublicUrl("jp").replace(/\/$/, "");
}
