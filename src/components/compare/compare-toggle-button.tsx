"use client";

import { useState } from "react";
import { GitCompareArrows, Check } from "lucide-react";
import { useCompare } from "@/components/compare/compare-provider";
import type { SiteMarket } from "@/lib/market/types";
import { TAP } from "@/lib/ui/touch-classes";

const COPY = {
  jp: {
    add: "比較に追加",
    added: "比較中",
    full: "比較は最大3本まで",
    duplicate: "すでに比較リストに入っています",
  },
  intl: {
    add: "Add to compare",
    added: "In compare",
    full: "Compare list is full (max 3)",
    duplicate: "Already in compare list",
  },
} as const;

interface CompareToggleButtonProps {
  slug: string;
  brand: string;
  model: string;
  siteMarket?: SiteMarket;
  variant?: "card" | "detail" | "compact";
  className?: string;
}

export function CompareToggleButton({
  slug,
  brand,
  model,
  siteMarket = "intl",
  variant = "card",
  className = "",
}: CompareToggleButtonProps) {
  const { isInCompare, addItem, removeItem } = useCompare();
  const [message, setMessage] = useState<string | null>(null);
  const copy = COPY[siteMarket];
  const selected = isInCompare(slug);

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (selected) {
      removeItem(slug);
      setMessage(null);
      return;
    }

    const result = addItem({ slug, brand, model });
    if (result.added) {
      setMessage(null);
      return;
    }

    if (result.reason === "full") {
      setMessage(copy.full);
    } else if (result.reason === "duplicate") {
      setMessage(copy.duplicate);
    }

    window.setTimeout(() => setMessage(null), 2500);
  }

  const baseClass =
    variant === "detail"
      ? "inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors"
      : variant === "compact"
        ? "inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
        : "inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors";

  const stateClass = selected
    ? "border-emerald-400 bg-emerald-100 text-emerald-900 ring-2 ring-emerald-300/70 hover:bg-emerald-100"
    : "border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700 active:bg-emerald-50";

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={selected}
        className={`${baseClass} ${TAP} ${stateClass}`}
      >
        {selected ? (
          <Check className={variant === "compact" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        ) : (
          <GitCompareArrows
            className={variant === "compact" ? "h-3.5 w-3.5" : "h-4 w-4"}
          />
        )}
        {selected ? copy.added : copy.add}
      </button>
      {message ? (
        <p className="mt-1 text-xs text-amber-700" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
