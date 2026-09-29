"use client";

import { Check, ClipboardCopy, ExternalLink } from "lucide-react";
import { useState } from "react";
import type { GscPriorityPage } from "@/lib/seo/gsc-links";
import { BING_WEBMASTER, buildGscUrlInspectionLink, GSC_HOME } from "@/lib/seo/gsc-links";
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
  return (
    <section className="rounded-xl border border-sky-200 bg-sky-50/80 p-5">
      <h2 className="text-sm font-semibold text-zinc-900">Google 検索への登録依頼</h2>
      <p className="mt-1 text-xs leading-relaxed text-zinc-600">
        サイトマップ・IndexNow はサーバー側で設定済みです。残りは Google に「この URL を検索結果に載せて」と依頼する作業だけです（Google
        ログインが必要なため、ボタン操作はこちらから代行できません）。
      </p>

      {!googleVerificationOnSite ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          補足: サイト HTML の Google 確認タグは未設定です。Search Console を{" "}
          <strong>ドメイン（pbprice.com）の DNS 確認</strong>で済ませているならそのままで問題ありません。
        </p>
      ) : (
        <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          Google 確認用 HTML タグは本番サイトに出力されています。
        </p>
      )}

      <ol className="mt-4 list-decimal space-y-4 pl-4 text-sm text-zinc-800">
        {pages.map((page, index) => (
          <li key={page.id} className="pl-1">
            <span className="font-medium">{page.title}</span>
            <p className="mt-1 font-mono text-xs text-zinc-500 break-all">{page.url}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <a
                href={buildGscUrlInspectionLink(page.url)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${TAP_OUTLINE} ${TAP} border-sky-300 bg-white text-sky-800 hover:bg-sky-100`}
              >
                手順 {index + 1}: Search Console で開く
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <CopyButton text={page.url} label="URL をコピー" />
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              ページが開いたら、表示を下までスクロールし{" "}
              <strong className="text-zinc-700">「インデックス登録をリクエスト」</strong>{" "}
              を押す（表示されない場合はすでに依頼済みか、Google 側の処理待ちです）。
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-sky-200/80 pt-4">
        <a
          href={GSC_HOME}
          target="_blank"
          rel="noopener noreferrer"
          className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-xs text-zinc-700`}
        >
          Search Console トップ
          <ExternalLink className="h-3 w-3" />
        </a>
        <a
          href={BING_WEBMASTER}
          target="_blank"
          rel="noopener noreferrer"
          className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-xs text-zinc-700`}
        >
          Bing Webmaster（任意・初回だけサイト追加）
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </section>
  );
}
