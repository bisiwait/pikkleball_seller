"use client";

import { Check, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { trackShare } from "@/lib/analytics/events";
import type { SiteMarket } from "@/lib/market/types";
import type { ShareContent } from "@/lib/share/gear-share";
import {
  appendShareUtm,
  buildLineShareUrl,
  buildXShareUrl,
  canUseNativeShare,
  type ShareMedium,
} from "@/lib/share/share-links";
import { trimForX } from "@/lib/share/social-templates";
import { TAP } from "@/lib/ui/touch-classes";

interface SharePanelProps {
  content: ShareContent;
  siteMarket?: SiteMarket;
  pageType?: "product" | "compare" | "catalog" | "diagnosis";
  variant?: "default" | "compact";
}

const COPY = {
  jp: {
    title: "このページをシェア",
    subtitle: "友達・コミュニティに送ると、リンク付きで拡散されます",
    native: "シェア",
    x: "X",
    line: "LINE",
    copy: "コピー",
    copied: "コピーしました",
  },
  intl: {
    title: "Share this page",
    subtitle: "Send to friends or communities — the link spreads automatically",
    native: "Share",
    x: "X",
    line: "LINE",
    copy: "Copy",
    copied: "Copied",
  },
} as const;

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LineIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.383c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314" />
    </svg>
  );
}

export function SharePanel({
  content,
  siteMarket = "intl",
  pageType = "product",
  variant = "default",
}: SharePanelProps) {
  const [copied, setCopied] = useState(false);
  const [nativeShareAvailable, setNativeShareAvailable] = useState(false);
  const copy = COPY[siteMarket];

  useEffect(() => {
    setNativeShareAvailable(canUseNativeShare());
  }, []);

  const shareUrl = (medium: ShareMedium) =>
    appendShareUtm(content.url, medium);

  const shareText = (medium: ShareMedium) =>
    content.body.replace(content.url, shareUrl(medium));

  const xShareText = trimForX(shareText("x"));

  async function handleCopy() {
    trackShare({ medium: "copy", pageType });
    await navigator.clipboard.writeText(shareText("copy"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleNativeShare() {
    trackShare({ medium: "native", pageType });
    const url = shareUrl("native");
    await navigator.share({
      title: content.headline,
      text: content.headline,
      url,
    });
  }

  const compactOutline =
    "inline-flex w-full min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-medium sm:w-auto";
  const defaultOutline =
    "inline-flex w-full min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium sm:w-auto";

  const outlineClass = variant === "compact" ? compactOutline : defaultOutline;

  const copyButtonClass = copied
    ? `${outlineClass} ${TAP} border-emerald-500 bg-emerald-100 text-emerald-800 ring-2 ring-emerald-300/70`
    : variant === "compact"
      ? `${outlineClass} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700`
      : `${outlineClass} ${TAP} border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50`;

  const buttons = (
    <div
      className={`grid max-w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap ${
        variant === "default" ? "sm:gap-3" : ""
      }`}
    >
      {nativeShareAvailable ? (
        <button
          type="button"
          onClick={handleNativeShare}
          className={
            variant === "compact"
              ? `${outlineClass} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700`
              : `${outlineClass} ${TAP} bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800`
          }
        >
          <Share2 className="h-4 w-4" />
          {copy.native}
        </button>
      ) : null}

      <a
        href={buildXShareUrl(xShareText)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackShare({ medium: "x", pageType })}
        className={
          variant === "compact"
            ? `${outlineClass} ${TAP} border-zinc-200 bg-white text-zinc-700 hover:border-emerald-300 hover:text-emerald-700`
            : `${outlineClass} ${TAP} bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-800`
        }
      >
        <XIcon className="h-4 w-4" />
        {copy.x}
      </a>

      {siteMarket === "jp" ? (
        <a
          href={buildLineShareUrl(content.headline, shareUrl("line"))}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackShare({ medium: "line", pageType })}
          className={
            variant === "compact"
              ? `${outlineClass} ${TAP} border-[#06C755] text-[#06C755] hover:bg-[#06C755]/5 active:bg-[#06C755]/15`
              : `${outlineClass} ${TAP} bg-[#06C755] text-white hover:bg-[#05b34c] active:bg-[#049940]`
          }
        >
          <LineIcon className="h-4 w-4" />
          {copy.line}
        </a>
      ) : null}

      <button type="button" onClick={handleCopy} className={copyButtonClass}>
        {copied ? (
          <Check className="h-4 w-4 text-emerald-700" />
        ) : (
          <Link2 className="h-4 w-4" />
        )}
        {copied ? copy.copied : copy.copy}
      </button>
    </div>
  );

  if (variant === "compact") {
    return buttons;
  }

  return (
    <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900">{copy.title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{copy.subtitle}</p>
      <div className="mt-4">{buttons}</div>
      <pre className="mt-4 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600">
        {content.body}
      </pre>
    </section>
  );
}
