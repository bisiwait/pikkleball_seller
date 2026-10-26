"use client";

import { useState } from "react";
import { buildXShareUrl } from "@/lib/share/share-links";
import { TAP, TAP_FILLED } from "@/lib/ui/touch-classes";

interface TodayXPostProps {
  gearSlug: string;
  postText: string;
  isJapan: boolean;
}

export function TodayXPost({ gearSlug, postText, isJapan }: TodayXPostProps) {
  const [opened, setOpened] = useState(false);
  const href = buildXShareUrl(postText);

  return (
    <section className="rounded-2xl border border-zinc-900 bg-zinc-950 p-5 text-white sm:p-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300">
        {isJapan ? "今日の投稿" : "Today's post"}
      </p>
      <pre className="mt-3 whitespace-pre-wrap break-all text-sm leading-relaxed text-zinc-100">
        {postText}
      </pre>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          setOpened(true);
          void fetch("/api/ops/social-posted", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ gearSlug }),
          });
        }}
        className={`${TAP_FILLED} ${TAP} mt-5 bg-white px-5 text-sm text-zinc-900 hover:bg-emerald-50`}
      >
        {isJapan ? "この内容でXに投稿" : "Post this on X"}
      </a>
      <p className="mt-3 text-xs leading-relaxed text-zinc-400">
        {opened
          ? isJapan
            ? "Xの投稿画面を開きました。そこでポストを押せば投稿されます。料金はかかりません。"
            : "X's compose screen is open. Press Post there. This does not use the paid API."
          : isJapan
            ? "文面は入った状態で開きます。Xの画面でポストを押すと投稿されます。API料金はかかりません。"
            : "The text is already filled in. Press Post on X. This does not use the paid API."}
      </p>
    </section>
  );
}
