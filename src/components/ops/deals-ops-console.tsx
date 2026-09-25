"use client";

import { Check, ClipboardCopy, ExternalLink, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { SiteMarket } from "@/lib/market/types";
import type { ShareContent } from "@/lib/share/gear-share";
import {
  fillOpsTemplate,
  getIsoWeekKey,
  getOpsMonthlyChecklist,
  getOpsPostTemplates,
  getOpsWeeklyChecklist,
  OPS_STORAGE_KEY,
  type OpsPostTemplate,
} from "@/lib/share/ops-content";
import { buildXShareUrl } from "@/lib/share/share-links";
import { socialHashtags, trimForX } from "@/lib/share/social-templates";

interface SuggestedDeal {
  brand: string;
  model: string;
  shareContent: ShareContent;
  slug: string;
  discountPercent: number | null;
}

interface DealsOpsConsoleProps {
  market: SiteMarket;
  dealsUrl: string;
  compareUrl: string;
  dealCount: number;
  suggestedDeals: SuggestedDeal[];
  xAccountUrl: string;
}

interface OpsStorageState {
  weekKey: string;
  weeklyChecked: string[];
  monthlyChecked: string[];
}

function loadStorage(): OpsStorageState {
  const weekKey = getIsoWeekKey();
  if (typeof window === "undefined") {
    return { weekKey, weeklyChecked: [], monthlyChecked: [] };
  }

  try {
    const raw = window.localStorage.getItem(OPS_STORAGE_KEY);
    if (!raw) return { weekKey, weeklyChecked: [], monthlyChecked: [] };
    const parsed = JSON.parse(raw) as OpsStorageState;
    if (parsed.weekKey !== weekKey) {
      return { weekKey, weeklyChecked: [], monthlyChecked: parsed.monthlyChecked ?? [] };
    }
    return {
      weekKey,
      weeklyChecked: parsed.weeklyChecked ?? [],
      monthlyChecked: parsed.monthlyChecked ?? [],
    };
  } catch {
    return { weekKey, weeklyChecked: [], monthlyChecked: [] };
  }
}

function saveStorage(state: OpsStorageState) {
  window.localStorage.setItem(OPS_STORAGE_KEY, JSON.stringify(state));
}

const TAP = "tap-feedback tap-feedback-strong";
const TAP_OUTLINE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors";
const TAP_FILLED =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors";

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TemplateCard({
  template,
  preview,
  market,
}: {
  template: OpsPostTemplate;
  preview: string;
  market: SiteMarket;
}) {
  const [copied, setCopied] = useState(false);
  const isJapan = market === "jp";
  const xText = trimForX(preview);

  async function handleCopy() {
    await navigator.clipboard.writeText(preview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-zinc-900">{template.title}</h3>
      <p className="mt-1 text-xs text-zinc-500">{template.whenToUse}</p>
      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-600">
        {preview}
      </pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className={
            copied
              ? `${TAP_OUTLINE} ${TAP} border-emerald-500 bg-emerald-100 text-emerald-800 ring-2 ring-emerald-300/70`
              : `${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700`
          }
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
          {copied ? (isJapan ? "コピー済" : "Copied") : isJapan ? "コピー" : "Copy"}
        </button>
        <a
          href={buildXShareUrl(xText)}
          target="_blank"
          rel="noopener noreferrer"
          className={`${TAP_FILLED} ${TAP} bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-800`}
        >
          <XIcon className="h-3.5 w-3.5" />
          X
        </a>
      </div>
    </article>
  );
}

function ChecklistSection({
  title,
  items,
  checked,
  onToggle,
}: {
  title: string;
  items: { id: string; label: string; hint: string; optional?: boolean }[];
  checked: string[];
  onToggle: (id: string) => void;
}) {
  const done = items.filter((item) => checked.includes(item.id)).length;
  const required = items.filter((item) => !item.optional);
  const requiredDone = required.filter((item) => checked.includes(item.id)).length;

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {requiredDone}/{required.length} 必須完了
            {done !== requiredDone ? `（任意含む ${done}/${items.length}）` : ""}
          </p>
        </div>
        <div className="h-2 w-24 overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{
              width: `${required.length ? (requiredDone / required.length) * 100 : 0}%`,
            }}
          />
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((item) => {
          const isChecked = checked.includes(item.id);
          return (
            <li key={item.id}>
              <label
                className={`tap-row flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 ${
                  isChecked
                    ? "border-emerald-200 bg-emerald-50/90"
                    : "border-transparent bg-transparent active:border-zinc-200 active:bg-zinc-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggle(item.id)}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="min-w-0">
                  <span
                    className={`text-sm ${isChecked ? "font-medium text-emerald-800 line-through decoration-emerald-400/70" : "text-zinc-900"}`}
                  >
                    {item.label}
                    {item.optional ? (
                      <span className="ml-1 text-xs font-normal text-zinc-400">（任意）</span>
                    ) : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{item.hint}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function DealsOpsConsole({
  market,
  dealsUrl,
  compareUrl,
  dealCount,
  suggestedDeals,
  xAccountUrl,
}: DealsOpsConsoleProps) {
  const isJapan = market === "jp";
  const weekKey = getIsoWeekKey();
  const [storage, setStorage] = useState<OpsStorageState>(() => loadStorage());

  useEffect(() => {
    setStorage(loadStorage());
  }, [weekKey]);

  useEffect(() => {
    saveStorage(storage);
  }, [storage]);

  const weeklyItems = getOpsWeeklyChecklist(market);
  const monthlyItems = getOpsMonthlyChecklist(market);
  const templates = getOpsPostTemplates(market);
  const tags = socialHashtags(market);

  const templatePreviews = useMemo(() => {
    const first = suggestedDeals[0];
    const second = suggestedDeals[1];
    const third = suggestedDeals[2];
    const sampleUrl = first?.shareContent.url ?? dealsUrl;
    const values: Record<string, string | number> = {
      brand: first?.brand ?? "JOOLA",
      model: first?.model ?? "Hyperion 3S",
      price: isJapan ? "¥29,800" : "$149.99",
      discount: first?.discountPercent ?? 15,
      code: "SAVE10",
      url: sampleUrl,
      dealsUrl,
      compareUrl,
      count: dealCount || 8,
      tags,
      brandA: first?.brand ?? "JOOLA",
      brandB: second?.brand ?? "Selkirk",
      brandC: third?.brand ?? "CRBN",
    };

    return templates.map((template) => ({
      template,
      preview: fillOpsTemplate(template.skeleton, values),
    }));
  }, [compareUrl, dealCount, dealsUrl, isJapan, suggestedDeals, tags, templates]);

  function toggleWeekly(id: string) {
    setStorage((prev) => ({
      ...prev,
      weeklyChecked: prev.weeklyChecked.includes(id)
        ? prev.weeklyChecked.filter((item) => item !== id)
        : [...prev.weeklyChecked, id],
    }));
  }

  function toggleMonthly(id: string) {
    setStorage((prev) => ({
      ...prev,
      monthlyChecked: prev.monthlyChecked.includes(id)
        ? prev.monthlyChecked.filter((item) => item !== id)
        : [...prev.monthlyChecked, id],
    }));
  }

  function resetWeekly() {
    setStorage((prev) => ({ ...prev, weekKey, weeklyChecked: [] }));
  }

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
              {isJapan ? "非公開・運用専用" : "Private ops console"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
              {isJapan ? "X 投稿 運用コンソール" : "X posting ops console"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600">
              {isJapan
                ? "deals ページからの手動投稿用チェックリストとテンプレートです。週2回の X 運用をここで管理できます（ブラウザに保存）。"
                : "Checklist and templates for manual posting from the deals page. Tracks weekly progress in your browser."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/pickleball/deals"
              className={`${TAP_FILLED} ${TAP} bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800`}
            >
              {isJapan ? "deals ページへ" : "Open deals page"}
            </Link>
            <a
              href={xAccountUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300`}
            >
              @pbprice10
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={resetWeekly}
              className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-zinc-600 hover:border-amber-300 hover:text-amber-800 active:bg-amber-50`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isJapan ? "今週をリセット" : "Reset week"}
            </button>
          </div>
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          {isJapan ? "対象週" : "Week"}: {weekKey}
          {" · "}
          {isJapan ? "deals 掲載" : "Deals listed"}: {dealCount}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr]">
        <div className="space-y-6">
          <ChecklistSection
            title={isJapan ? "今週のチェックリスト（週2投稿）" : "This week's checklist"}
            items={weeklyItems}
            checked={storage.weeklyChecked}
            onToggle={toggleWeekly}
          />
          <ChecklistSection
            title={isJapan ? "月次チェック（月初に）" : "Monthly checks"}
            items={monthlyItems}
            checked={storage.monthlyChecked}
            onToggle={toggleMonthly}
          />

          <section className="rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-zinc-900">
              {isJapan ? "クイックリンク" : "Quick links"}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/pickleball/deals" className="tap-feedback inline-block rounded px-1 py-0.5 text-emerald-700 hover:underline active:bg-emerald-50">
                  /pickleball/deals
                </Link>
              </li>
              <li>
                <Link href="/pickleball/compare" className="tap-feedback inline-block rounded px-1 py-0.5 text-emerald-700 hover:underline active:bg-emerald-50">
                  /pickleball/compare
                </Link>
              </li>
              <li>
                <a href="/feed/deals.xml" className="tap-feedback inline-block rounded px-1 py-0.5 text-emerald-700 hover:underline active:bg-emerald-50">
                  /feed/deals.xml
                </a>
              </li>
              <li>
                <a
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-feedback inline-block rounded px-1 py-0.5 text-emerald-700 hover:underline active:bg-emerald-50"
                >
                  Google Search Console
                </a>
              </li>
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {suggestedDeals.length > 0 ? (
            <section className="rounded-xl border border-zinc-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-zinc-900">
                {isJapan ? "今週のおすすめピック（上位3件）" : "Suggested picks (top 3)"}
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                {isJapan
                  ? "deals ページでそのまま X 投稿できます"
                  : "Post directly from the deals page"}
              </p>
              <ul className="mt-4 space-y-3">
                {suggestedDeals.map((deal) => (
                  <li
                    key={deal.slug}
                    className="flex flex-col gap-2 rounded-lg border border-zinc-100 bg-zinc-50 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {deal.brand} {deal.model}
                      </p>
                      {deal.discountPercent != null && deal.discountPercent > 0 ? (
                        <p className="text-xs text-amber-700">{deal.discountPercent}% OFF</p>
                      ) : (
                        <p className="text-xs text-emerald-700">
                          {isJapan ? "最安値" : "Best price"}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Link
                        href={`/pickleball/deals#deal-${deal.slug}`}
                        className={`${TAP_OUTLINE} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300`}
                      >
                        {isJapan ? "deals で開く" : "On deals"}
                      </Link>
                      <a
                        href={buildXShareUrl(trimForX(deal.shareContent.body))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${TAP_FILLED} ${TAP} bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-800`}
                      >
                        <XIcon className="h-3 w-3" />
                        X
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h2 className="text-sm font-semibold text-zinc-900">
              {isJapan ? "X 投稿テンプレート" : "X post templates"}
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {isJapan
                ? "サンプル値は現在の deals から自動入力。コピーして編集するか、そのまま X へ。"
                : "Sample values come from current deals. Copy, edit, or post to X."}
            </p>
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              {templatePreviews.map(({ template, preview }) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  preview={preview}
                  market={market}
                />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
