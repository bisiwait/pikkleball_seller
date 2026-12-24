import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_DIADEM: GuideEditorialContent = {
  sections: [
    {
      h2: "Diadem（ダイアデム）の特徴",
      paragraphs: [
        [
          "Diademはテニス用品からピックルボールに参入したブランドで、スピン性能と打球感の作り込みに特徴があります。入門モデルからハイエンドまで価格帯が広く、コストパフォーマンスの良いモデルも多いメーカーです。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        ["Warrior（ウォーリアー）：コントロール性能を重視した代表シリーズです。"],
        ["Edge 18K：カーボン面でスピン性能を高めたハイエンドモデルです。"],
        ["Icon / Vice：形状や打球感のバリエーションが選べます。"],
        [
          "手頃な価格のモデルも多いため、",
          {
            type: "link",
            href: "/pickleball/guide/yasui",
            text: "安いパドルのガイド",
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
        question: "Q. Diademは初心者にも向いていますか？",
        answer: [
          "A. 入門モデルが手頃な価格で揃っているため、最初の1本にも選びやすいブランドです。",
        ],
      },
      {
        question: "Q. Diademは日本で買えますか？",
        answer: [
          "A. 楽天市場やAmazonなどで購入できます。各商品ページから購入先の価格を確認してください。",
        ],
      },
      {
        question: "Q. テニス経験者に向いていますか？",
        answer: [
          "A. スピン性能が高いモデルが多く、テニスのスイングを活かしたい人に合います。",
        ],
      },
    ],
  },
};