import type { SiteMarket } from "@/lib/market/types";

export interface OpsChecklistItem {
  id: string;
  label: string;
  hint: string;
  optional?: boolean;
}

export interface OpsPostTemplate {
  id: string;
  title: string;
  whenToUse: string;
  /** Placeholders: {brand} {model} {price} {discount} {code} {url} {dealsUrl} {count} {tags} */
  skeleton: string;
}

const JP_WEEKLY_CHECKLIST: OpsChecklistItem[] = [
  {
    id: "pick_product",
    label: "deals から投稿する商品を1本選ぶ",
    hint: "割引率が高い・人気ブランド・画像がきれいなものを優先",
  },
  {
    id: "post_1",
    label: "X 投稿 #1（単品）を投稿",
    hint: "各カードの「X」ボタン → @pbprice10 から投稿",
  },
  {
    id: "post_2",
    label: "X 投稿 #2（deals 一覧 or Compare ネタ）",
    hint: "ページ上部の一覧シェア、または Compare 3本比較",
  },
  {
    id: "verify_link",
    label: "投稿前：リンクが jp.pbprice.com か確認",
    hint: "アフィリエイト計測のため UTM 付き URL のまま使う",
  },
  {
    id: "engagement",
    label: "（任意）ピックルボール関連の投稿にリプライ",
    hint: "週1回でも可。アカウントの露出が増える",
    optional: true,
  },
];

const INTL_WEEKLY_CHECKLIST: OpsChecklistItem[] = [
  {
    id: "pick_product",
    label: "Pick one deal from the deals page",
    hint: "Prefer high discount % or well-known brands",
  },
  {
    id: "post_1",
    label: "X post #1 (single product)",
    hint: "Use the X button on a deal card",
  },
  {
    id: "post_2",
    label: "X post #2 (deals digest or compare)",
    hint: "Share the digest at the top, or a 3-paddle compare",
  },
  {
    id: "verify_link",
    label: "Before posting: confirm links use www.pbprice.com",
    hint: "Keep UTM-tagged URLs for tracking",
  },
  {
    id: "engagement",
    label: "(Optional) Reply to pickleball posts",
    hint: "Once a week is enough",
    optional: true,
  },
];

const JP_MONTHLY_CHECKLIST: OpsChecklistItem[] = [
  {
    id: "search_console",
    label: "（任意）Search Console 上段の URL 欄で /pickleball を確認",
    hint: "「Google に登録されています」なら十分。ボタンが無くても OK",
    optional: true,
  },
  {
    id: "review_deals",
    label: "deals の件数・内容を確認（0件なら価格同期を確認）",
    hint: "0件が続く場合は sync ログを確認",
  },
];

const INTL_MONTHLY_CHECKLIST: OpsChecklistItem[] = [
  {
    id: "search_console",
    label: "Review clicks and queries in Search Console",
    hint: "https://search.google.com/search-console",
  },
  {
    id: "review_deals",
    label: "Check deals count and content",
    hint: "If empty for days, verify price sync",
  },
];

const JP_TEMPLATES: OpsPostTemplate[] = [
  {
    id: "single_discount",
    title: "単品セール（%OFF あり）",
    whenToUse: "週1のメイン投稿。deals カードの自動文をそのまま使うのが最短",
    skeleton:
      "【{discount}%OFF】{brand} {model} が {price}\n価格比較 ↓\n{url}\n{tags}",
  },
  {
    id: "single_best",
    title: "単品・最安値",
    whenToUse: "割引がなくても楽天/Amazon 最安値なら使える",
    skeleton:
      "【最安値】{brand} {model} {price}\nAmazon.co.jp・楽天を比較 ↓\n{url}\n{tags}",
  },
  {
    id: "deals_digest",
    title: "deals 一覧ダイジェスト",
    whenToUse: "週2回目 or セールが複数ある週",
    skeleton:
      "【本日のセール】クーポン・割引パドル {count}本\n最安値・クーポン付き一覧 ↓\n{dealsUrl}\n{tags}",
  },
  {
    id: "compare",
    title: "3本 Compare ネタ",
    whenToUse: "迷いやすい価格帯（1〜3万円）で Compare したとき",
    skeleton:
      "【比較】{brandA} vs {brandB} vs {brandC}\n最安ショップ・価格を一覧比較 ↓\n{compareUrl}\n{tags}",
  },
  {
    id: "coupon_code",
    title: "クーポンコード付き",
    whenToUse: "コードがある商品のみ。コード行を忘れずに",
    skeleton:
      "【クーポン】{brand} {model} {price}\nコード: {code}\n価格比較 ↓\n{url}\n{tags}",
  },
];

const INTL_TEMPLATES: OpsPostTemplate[] = [
  {
    id: "single_discount",
    title: "Single deal (% OFF)",
    whenToUse: "Primary weekly post — use auto copy on deal cards",
    skeleton:
      "{discount}% OFF — {brand} {model} at {price}\nCompare prices ↓\n{url}\n{tags}",
  },
  {
    id: "deals_digest",
    title: "Deals digest",
    whenToUse: "Second weekly post or when many deals exist",
    skeleton:
      "Today's paddle deals — {count} coupons & discounts\nBrowse the list ↓\n{dealsUrl}\n{tags}",
  },
  {
    id: "compare",
    title: "3-paddle compare",
    whenToUse: "After comparing three paddles in the same price tier",
    skeleton:
      "Compare: {brandA} vs {brandB} vs {brandC}\nSide-by-side prices ↓\n{compareUrl}\n{tags}",
  },
];

export function getOpsWeeklyChecklist(market: SiteMarket): OpsChecklistItem[] {
  return market === "jp" ? JP_WEEKLY_CHECKLIST : INTL_WEEKLY_CHECKLIST;
}

export function getOpsMonthlyChecklist(market: SiteMarket): OpsChecklistItem[] {
  return market === "jp" ? JP_MONTHLY_CHECKLIST : INTL_MONTHLY_CHECKLIST;
}

export function getOpsPostTemplates(market: SiteMarket): OpsPostTemplate[] {
  return market === "jp" ? JP_TEMPLATES : INTL_TEMPLATES;
}

export function fillOpsTemplate(
  skeleton: string,
  values: Record<string, string | number>,
): string {
  return skeleton.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value != null ? String(value) : match;
  });
}

export function getIsoWeekKey(date = new Date()): string {
  const utc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
  );
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export const OPS_STORAGE_KEY = "pbprice-deals-ops-v1";
