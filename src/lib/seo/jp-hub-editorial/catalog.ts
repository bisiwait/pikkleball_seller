import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

export const JP_HUB_EDITORIAL_CATALOG: GuideEditorialContent = {
  sections: [
    {
      h2: "PBprice JPについて",
      paragraphs: [
        [
          "PBprice JPは、ピックルボールパドルの国内価格を比較できるサイトです。JOOLA、Selkirk、Six Zeroなど主要ブランドのパドルについて、楽天市場やAmazonなど国内ショップの価格を集計し、モデルごとに最安値を確認できます。表示価格は掲載時点のもののため、購入前に販売店ページで最新価格と在庫をご確認ください。",
        ],
      ],
    },
    {
      h2: "パドル選びの基本",
      paragraphs: [
        [
          "パドル選びで見るべきポイントは、厚さ・形状・予算の3つです。",
        ],
        [
          "厚さ：16mm前後はコントロールと安定感、14mm以下はパワーと反発が特徴です。",
          {
            type: "link",
            href: "/pickleball/guide/16mm",
            text: "16mmパドルの一覧",
          },
        ],
        [
          "形状：ワイドボディは安定感、エロンゲーテッドはリーチとパワー。プレースタイルに合わせて選びます。",
        ],
        [
          "予算：入門モデルは1万円台前半、中核モデルは1.5万〜2.5万円、ハイエンドは2.5万円以上が目安です。",
          {
            type: "link",
            href: "/pickleball/guide",
            text: "予算別ガイド",
          },
        ],
        [
          "初めての1本なら",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "、全体像を知りたい場合は",
          {
            type: "link",
            href: "/pickleball/guide/osusume",
            text: "おすすめパドルのガイド",
          },
          "をご覧ください。",
        ],
      ],
    },
    {
      h2: "ブランドから探す",
      paragraphs: [
        [
          "JOOLA（ヨーラ）：パワーとスピン性能、トッププロの使用率が高いブランド",
        ],
        [
          "Selkirk（セルカーク）：入門からハイエンドまでラインナップが最も広いブランド",
        ],
        [
          "Six Zero（シックスゼロ）：スピン性能の高さで人気のオーストラリア発ブランド",
        ],
        [
          "Diadem（ダイアデム）：価格帯が広くコストパフォーマンスの良いモデルが多いブランド",
        ],
        ["HEAD（ヘッド）：日本で入手しやすい入門〜中級向けブランド"],
        ["Wilson（ウィルソン）：Vesperシリーズを中心に展開するテニス大手"],
        ["Paddletek（パドルテック）：コントロール性能に定評のある老舗ブランド"],
        ["Gearbox（ギアボックス）：独自構造で耐久性に特徴のあるブランド"],
      ],
    },
  ],
  faq: {
    h2: "よくある質問",
    items: [
      {
        question: "Q. 表示されている価格は確定価格ですか？",
        answer: [
          "A. 掲載時点の価格です。店舗側で変動するため、購入前にリンク先で最新価格をご確認ください。",
        ],
      },
      {
        question: "Q. 初心者はどのパドルを買えばいいですか？",
        answer: [
          "A. 16mmのコントロール寄りモデルがおすすめです。",
          {
            type: "link",
            href: "/pickleball/guide/beginner",
            text: "初心者向けパドル",
          },
          "で予算の目安も解説しています。",
        ],
      },
      {
        question: "Q. 楽天市場とAmazon、どちらで買うのがいいですか？",
        answer: [
          "A. 同じモデルでも価格が違います。各商品ページで購入先の価格を比べて、送料込みで安い方を選んでください。",
        ],
      },
    ],
  },
};