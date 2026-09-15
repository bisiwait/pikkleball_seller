"use client";

import { useRouter } from "next/navigation";
import {
  DESTINATION_COOKIE,
  DESTINATION_OPTIONS,
} from "@/lib/shipping/constants";
import type { DestinationCountry } from "@/lib/shipping/types";

interface DestinationSelectorProps {
  value: DestinationCountry;
  className?: string;
}

export function DestinationSelector({
  value,
  className = "",
}: DestinationSelectorProps) {
  const router = useRouter();

  function handleChange(nextValue: DestinationCountry) {
    document.cookie = `${DESTINATION_COOKIE}=${nextValue}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  }

  return (
    <label className={`inline-flex items-center gap-2 text-sm ${className}`}>
      <span className="text-zinc-500">配送先</span>
      <select
        value={value}
        onChange={(event) =>
          handleChange(event.target.value as DestinationCountry)
        }
        className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-sm text-zinc-900 shadow-sm outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        aria-label="配送先国を選択"
      >
        {DESTINATION_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
