import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_GEARBOX: GuideEditorialContent = {
  sections: [
    {
      h2: "Gearbox（ギアボックス）の特徴",
      paragraphs: [
        [
          "Gearboxは独自の内部構造を採用するブランドで、耐久性と打球感の個性に特徴があります。一般的なハニカムコアとは異なる構造のため、他のブランドとは違う打球感を好むプレーヤーに選ばれています。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        ["GBX / GXシリーズ：ブランドの代表モデルです。"],
        ["Proシリーズ：上級者向けのハイエンドモデルです。"],
        [
          "打球感の好みが分かれるブランドのため、可能であれば試打してから選ぶのがおすすめです。",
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
        question: "Q. Gearboxは初心者に向いていますか？",
        answer: [
          "A. 打球感に個性があるため、初心者は一般的なモデルから始めるのが無難です。",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "をご覧ください。",
        ],
      },
      {
        question: "Q. Gearboxは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazonなどで購入できます。各商品ページから購入先の価格を確認してください。",
        ],
      },
      {
        question: "Q. 耐久性はどうですか？",
        answer: [
          "A. 独自構造により耐久性に定評があります。長く使いたい人の候補になります。",
        ],
      },
    ],
  },
};