"use client";

import { Check, ClipboardCopy } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { GscPriorityPage } from "@/lib/seo/gsc-links";
import { GSC_HOME } from "@/lib/seo/gsc-links";
import { TAP, TAP_OUTLINE } from "@/lib/ui/touch-classes";

interface GscIndexPanelProps {
  pages: GscPriorityPage[];
  googleVerificationOnSite: boolean;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-xs text-zinc-700 hover:border-emerald-300`}
    >
      {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <ClipboardCopy className="h-3 w-3" />}
      {copied ? "コピー済" : label}
    </button>
  );
}

export function GscIndexPanel({ pages, googleVerificationOnSite }: GscIndexPanelProps) {
  const primary = pages[0];

  return (
    <section className="rounded-xl border border-sky-200 bg-sky-50/80 p-5">
      <h2 className="text-lg font-semibold text-zinc-900">Google Search Console（任意）</h2>

      <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
        <p className="font-semibold">まず知っておいてください</p>
        <p className="mt-1 leading-relaxed">
          サイトマップはすでに <strong>成功（441 URL）</strong> です。Google は順番に読みに来ます。
          <strong className="block mt-2">
            「インデックス登録をリクエスト」ボタンは必須ではありません。見つからなくても問題ありません。
          </strong>
        </p>
      </div>

      {!googleVerificationOnSite ? (
        <p className="mt-3 text-xs text-zinc-600">
          所有権は DNS（pbprice.com）で確認済みなら、そのままで大丈夫です。
        </p>
      ) : null}

      <div className="mt-5 rounded-lg border border-zinc-200 bg-white p-4">
        <p className="text-sm font-semibold text-zinc-900">
          それでも早く載せたいときだけ（1 URL・約2分）
        </p>

        <div className="mt-4 space-y-3 text-sm text-zinc-800">
          <Step n={1}>
            <a
              href={GSC_HOME}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-800 underline underline-offset-2"
            >
              Search Console を開く
            </a>
            （左上が <strong>pbprice.com</strong> になっていること）
          </Step>

          <Step n={2}>
            画面<strong>いちばん上</strong>（Google のロゴの右）の検索バーを使う。
            <br />
            あなたの画面では <strong>「pbprice.com 内のすべての URL を検査」</strong>{" "}
            と書いてある横長の枠（虫眼鏡アイコン付き）。
            <br />
            または左メニューの <strong>「URL 検査」</strong> をクリックしても同じです。
          </Step>

          <Step n={3}>
            下の URL をコピーして、そのボックスに<strong>貼り付け → Enter</strong>。
            {primary ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="block max-w-full break-all rounded bg-zinc-100 px-2 py-1 text-xs">
                  {primary.url}
                </code>
                <CopyButton text={primary.url} label="この URL をコピー" />
              </div>
            ) : null}
          </Step>

          <Step n={4}>
            <strong>10〜60 秒待つ。</strong>
            「ライブ URL をテスト中…」などの表示が終わるまで触らない。
          </Step>

          <Step n={5}>
            結果が出たあと、同じ画面の<strong>下の方</strong>を見る。
            <ul className="mt-2 list-disc space-y-2 pl-5 text-xs leading-relaxed text-zinc-700">
              <li>
                <strong className="text-zinc-900">「インデックス登録をリクエスト」</strong>
                という青いボタン → 押してよい（1日数回まで）
              </li>
              <li>
                <strong className="text-zinc-900">「URL は Google に登録されています」</strong>
                （英語: URL is on Google）だけ → <strong>もう完了。ボタンは出ません</strong>
              </li>
              <li>
                ボタンがどこにもない → <strong>サイトマップ任せで OK</strong>。探し続けなくてよい
              </li>
            </ul>
          </Step>
        </div>

        <p className="mt-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
          よくある勘違い: いま見ている <strong>「サマリー」</strong> や左の{" "}
          <strong>「サイトマップ」</strong> には依頼ボタンは出ません。
          <strong className="text-zinc-700">上の「…すべての URL を検査」</strong>{" "}
          か <strong className="text-zinc-700">左の「URL 検査」</strong>{" "}
          から URL を入れてください。
        </p>
      </div>

      {pages.length > 1 ? (
        <details className="mt-4 rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium text-zinc-800">
            ほかの URL（deals / compare）も試す
          </summary>
          <ul className="mt-3 space-y-2 text-xs text-zinc-600">
            {pages.slice(1).map((page) => (
              <li key={page.id} className="flex flex-wrap items-center gap-2">
                <span className="text-zinc-800">{page.title}:</span>
                <code className="break-all">{page.url}</code>
                <CopyButton text={page.url} label="コピー" />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-900">
        {n}
      </span>
      <div className="min-w-0 pt-0.5 leading-relaxed">{children}</div>
    </div>
  );
}
