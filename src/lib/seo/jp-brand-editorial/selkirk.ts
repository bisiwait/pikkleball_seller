import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_BRAND_EDITORIAL_SELKIRK: GuideEditorialContent = {
  sections: [
    {
      h2: "Selkirk（セルカーク）の特徴",
      paragraphs: [
        [
          "Selkirkはピックルボール専業の大手ブランドで、入門モデルからトッププロ向けまでラインナップが最も広いメーカーの一つです。打球感の作り込みに定評があり、コントロール重視のモデルも充実しています。",
        ],
      ],
    },
    {
      h2: "代表シリーズと選び方",
      paragraphs: [
        [
          "SLKシリーズ：入門〜初中級向け。価格が手頃で、最初の1本に選びやすいシリーズです。",
        ],
        ["AMPED / LUXX：コントロール性能を重視した中核シリーズです。"],
        ["VANGUARD / Projectシリーズ：トッププロ向けのハイエンドモデルです。"],
        [
          "予算に合わせて選べるのがSelkirkの強みです。",
          {
            type: "link",
            href: "/pickleball/guide",
            text: "予算別ガイド",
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
        question: "Q. 初心者にはどのシリーズがいいですか？",
        answer: [
          "A. SLKシリーズがおすすめです。価格が手頃で品質も安定しています。",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "もご覧ください。",
        ],
      },
      {
        question: "Q. Selkirkは日本で買えますか？",
        answer: [
          "A. 正規代理店や楽天市場、Amazonなどで購入できます。保証を重視する場合は正規品かどうかを確認してください。",
        ],
      },
      {
        question: "Q. SLKと上位シリーズの違いは何ですか？",
        answer: [
          "A. 表面素材やコアの品質、打球感の繊細さが違います。プレー頻度が上がってきたら上位シリーズへの買い替えを検討してください。",
        ],
      },
    ],
  },
};