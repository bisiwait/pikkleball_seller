import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_WILSON: GuideEditorialContent = {
  sections: [
    {
      h2: "Wilson（ウィルソン）の特徴",
      paragraphs: [
        [
          "Wilsonはテニス用品の大手ブランドで、ピックルボールではVesperシリーズを中心に展開しています。テニスで培ったラケット技術を活かした打球感が特徴です。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        ["Vesper Control：コントロール性能を重視したモデルです。"],
        ["Vesper Power：パワーを重視したモデルです。"],
        [
          "モデル数は多くありませんが、コントロールとパワーの2方向から選べます。",
          {
            type: "link",
            href: "/pickleball/guide/control",
            text: "コントロール系",
          },
          "と",
          {
            type: "link",
            href: "/pickleball/guide/power",
            text: "パワー系",
          },
          "を比べてください。",
        ],
      ],
    },
  ],
  faq: {
    h2: "よくある質問",
    items: [
      {
        question: "Q. Wilsonは初心者に向いていますか？",
        answer: [
          "A. Vesper Controlは安定感があり、初心者から中級者まで使えます。",
        ],
      },
      {
        question: "Q. Wilsonは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazonなどで購入できます。各商品ページから購入先の価格を確認してください。",
        ],
      },
      {
        question: "Q. テニス経験者に向いていますか？",
        answer: [
          "A. テニスラケットに近い打球感を好む人には合いやすいブランドです。",
        ],
      },
    ],
  },
};