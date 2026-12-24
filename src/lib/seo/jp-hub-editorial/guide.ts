import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_HUB_EDITORIAL_GUIDE: GuideEditorialContent = {
  sections: [
    {
      h2: "目的別ガイドの選び方",
      paragraphs: [
        [
          "ピックルボールパドルの選び方は、目的によって見るべきガイドが変わります。",
        ],
        [
          "初めての1本を探している：",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "で予算と厚さの目安を確認してください。",
        ],
        [
          "全体像を知りたい：",
          {
            type: "link",
            href: "/pickleball/guide/osusume",
            text: "おすすめパドルのガイド",
          },
          "で選び方の3つの軸を解説しています。",
        ],
        [
          "予算が決まっている：1.5万円以下、1.5万〜2.5万円、2.5万円以上の",
          {
            type: "link",
            href: "/pickleball/guide",
            text: "予算別ガイド",
          },
          "をご覧ください。",
        ],
        [
          "プレースタイルで選びたい：安定感重視なら",
          {
            type: "link",
            href: "/pickleball/guide/control",
            text: "コントロール系",
          },
          "、攻撃重視なら",
          {
            type: "link",
            href: "/pickleball/guide/power",
            text: "パワー系",
          },
          "が候補です。",
        ],
        [
          "とにかく安く買いたい：",
          {
            type: "link",
            href: "/pickleball/guide/yasui",
            text: "安いパドルのガイド",
          },
          "で失敗しない買い方を解説しています。",
        ],
      ],
    },
  ],
  faq: {
    h2: "よくある質問",
    items: [
      {
        question: "Q. パドルの厚さは何mmがいいですか？",
        answer: [
          "A. 迷ったら16mmがおすすめです。コントロールしやすく、初心者から上級者まで使えます。",
          {
            type: "link",
            href: "/pickleball/guide/16mm",
            text: "16mmパドルの一覧",
          },
        ],
      },
      {
        question: "Q. 高いパドルほど上手くなりますか？",
        answer: [
          "A. パドルだけで上達が決まるわけではありません。自分のスタイルに合ったモデルを選ぶことが重要です。",
        ],
      },
      {
        question: "Q. どのくらいで買い替えますか？",
        answer: [
          "A. プレー頻度によりますが、表面のザラつきが取れてスピンがかかりにくくなったら買い替えの目安です。",
        ],
      },
    ],
  },
};