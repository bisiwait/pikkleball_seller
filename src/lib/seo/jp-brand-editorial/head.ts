import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_HEAD: GuideEditorialContent = {
  sections: [
    {
      h2: "HEAD（ヘッド）の特徴",
      paragraphs: [
        [
          "HEADはテニス用品の大手ブランドで、ピックルボールでも入門から中級向けのモデルを中心に展開しています。スポーツ用品店でも扱いが多く、日本で入手しやすいのが特徴です。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        ["Radical（ラジカル）：バランスの良い中核シリーズです。"],
        ["Extreme（エクストリーム）：パワー寄りのモデルです。"],
        ["Gravity（グラビティ）：コントロール寄りのモデルです。"],
        [
          "最初の1本や、予備のパドルとして選びやすい価格帯が中心です。",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "もご覧ください。",
        ],
      ],
    },
  ],
  faq: {
    h2: "よくある質問",
    items: [
      {
        question: "Q. HEADは初心者に向いていますか？",
        answer: [
          "A. 向いています。入門モデルが手頃で、日本のスポーツ用品店でも購入できます。",
        ],
      },
      {
        question: "Q. HEADは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazon、スポーツ用品店で購入できます。",
        ],
      },
      {
        question: "Q. 上級者向けモデルはありますか？",
        answer: [
          "A. 中級向けまでが中心です。ハイエンドを探す場合は",
          {
            type: "link",
            href: "/pickleball/guide/budget/over-25000",
            text: "2.5万円以上のモデル",
          },
          "も比べてください。",
        ],
      },
    ],
  },
};