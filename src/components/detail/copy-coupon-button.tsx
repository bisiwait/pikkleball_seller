"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { trackCouponCopy } from "@/lib/analytics/events";

interface CopyCouponButtonProps {
  code: string;
  gearSlug?: string;
  retailerName?: string;
}

export function CopyCouponButton({
  code,
  gearSlug,
  retailerName,
}: CopyCouponButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    trackCouponCopy({ code, gearSlug, retailerName });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 transition-colors hover:bg-amber-100"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {code}
    </button>
  );
}
