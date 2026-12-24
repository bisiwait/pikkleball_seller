import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_JOOLA: GuideEditorialContent = {
  sections: [
    {
      h2: "JOOLA（ヨーラ）の特徴",
      paragraphs: [
        [
          "JOOLAは卓球用品で知られるブランドで、ピックルボールでもトッププロの使用率が高いメーカーです。パワーとスピン性能に優れたモデルが多く、攻撃的なプレースタイルのプレーヤーに選ばれています。ベン・ジョンズをはじめとするトップ選手のシグネチャーモデルも展開しています。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        [
          "Perseus（ペルセウス）：エロンゲーテッド形状のパワー系。ドライブで押し込むスタイルに合います。",
        ],
        [
          "Scorpeus（スコーピアス）：ワイドボディで安定感とパワーのバランスが良いシリーズです。",
        ],
        ["Hyperion（ハイパーイオン）：形状と打球感のバリエーションが豊富です。"],
        [
          "厚さは14mmのパワー寄りから16mmのコントロール寄りまで選べます。迷ったら",
          {
            type: "link",
            href: "/pickleball/guide/osusume",
            text: "おすすめパドルのガイド",
          },
          "も参考にしてください。",
        ],
      ],
    },
  ],
  faq: {
    h2: "よくある質問",
    items: [
      {
        question: "Q. JOOLAは初心者にも向いていますか？",
        answer: [
          "A. パワー系モデルが多いため、初心者は16mmのコントロール寄りモデルか、",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "から検討するのがおすすめです。",
        ],
      },
      {
        question: "Q. JOOLAのパドルは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazonなどで購入できます。各商品ページから購入先の価格を確認してください。並行輸入品はメーカー保証の対象外になる場合があります。",
        ],
      },
      {
        question: "Q. どのモデルが人気ですか？",
        answer: [
          "A. PerseusとScorpeusの上位モデルが人気です。価格は変動するため、商品ページで最新価格をご確認ください。",
        ],
      },
    ],
  },
};