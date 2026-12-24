import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_PADDLETEK: GuideEditorialContent = {
  sections: [
    {
      h2: "Paddletek（パドルテック）の特徴",
      paragraphs: [
        [
          "Paddletekはピックルボール専業の老舗ブランドで、長年プロ選手にも愛用されてきました。コントロール性能と打球感の安定感に定評があり、守備から組み立てるスタイルのプレーヤーに選ばれています。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        ["Tempest（テンペスト）：コントロール性能を重視した代表シリーズです。"],
        ["Bantam（バンタム）：パワー寄りのモデルです。"],
        ["Phoenix（フェニックス）：入門〜中級向けの手頃なシリーズです。"],
        [
          "安定感を重視する人は",
          {
            type: "link",
            href: "/pickleball/guide/control",
            text: "コントロール系パドル",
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
        question: "Q. Paddletekは初心者に向いていますか？",
        answer: [
          "A. Phoenixシリーズなど手頃なモデルがあり、最初の1本にも選びやすいブランドです。",
        ],
      },
      {
        question: "Q. Paddletekは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazonなどで購入できます。各商品ページから購入先の価格を確認してください。",
        ],
      },
      {
        question: "Q. どのシリーズが人気ですか？",
        answer: [
          "A. Tempestシリーズが長年の定番です。コントロール重視の人に人気があります。",
        ],
      },
    ],
  },
};