"use client";

import { useRef, useState, type MouseEvent } from "react";
import { buildXShareUrl } from "@/lib/share/share-links";
import { TAP, TAP_FILLED } from "@/lib/ui/touch-classes";

interface TodayXPostProps {
  gearSlug: string;
  postText: string;
  imageUrl: string | null;
  isJapan: boolean;
}

type ImageCopyState = "idle" | "copied" | "failed" | "none";

function pngFromImage(image: HTMLImageElement): Promise<Blob> {
  const maxEdge = 1200;
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context || image.naturalWidth === 0) {
    return Promise.reject(new Error("image"));
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("png"))), "image/png");
  });
}

export function TodayXPost({
  gearSlug,
  postText,
  imageUrl,
  isJapan,
}: TodayXPostProps) {
  const [opened, setOpened] = useState(false);
  const [imageCopy, setImageCopy] = useState<ImageCopyState>("idle");
  const imageRef = useRef<HTMLImageElement>(null);
  const href = buildXShareUrl(postText);
  const previewSrc = imageUrl
    ? `/api/ops/paddle-image?slug=${encodeURIComponent(gearSlug)}`
    : null;

  function openCompose() {
    window.open(href, "_blank", "noopener,noreferrer");
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setOpened(true);
    void fetch("/api/ops/social-posted", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ gearSlug }),
    });

    const image = imageRef.current;
    if (!image || !navigator.clipboard?.write) {
      setImageCopy(imageUrl ? "failed" : "none");
      openCompose();
      return;
    }

    window.focus();
    const copy = navigator.clipboard.write([
      new ClipboardItem({ "image/png": pngFromImage(image) }),
    ]);
    void copy
      .then(() => {
        setImageCopy("copied");
        openCompose();
      })
      .catch(() => {
        setImageCopy("failed");
        openCompose();
      });
  }

  return (
    <section className="rounded-2xl border border-zinc-900 bg-zinc-950 p-5 text-white sm:p-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300">
        {isJapan ? "今日の投稿" : "Today's post"}
      </p>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        {previewSrc ? (
          // Same-origin so the click can copy the pixels. Also the paste fallback.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            src={previewSrc}
            alt={isJapan ? "投稿する商品画像" : "Image to attach"}
            className="h-36 w-36 shrink-0 rounded-xl bg-white object-contain"
          />
        ) : null}
        <pre className="min-w-0 flex-1 whitespace-pre-wrap break-all text-sm leading-relaxed text-zinc-100">
          {postText}
        </pre>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={`${TAP_FILLED} ${TAP} mt-5 bg-white px-5 text-sm text-zinc-900 hover:bg-emerald-50`}
      >
        {isJapan ? "この内容でXに投稿" : "Post this on X"}
      </a>
      <p className="mt-3 text-xs leading-relaxed text-zinc-400">
        {hintText(isJapan, opened, imageCopy)}
      </p>
    </section>
  );
}

function hintText(
  isJapan: boolean,
  opened: boolean,
  imageCopy: ImageCopyState,
): string {
  if (!opened) {
    return isJapan
      ? "ボタンで画像をコピーし、文面入りのXを開きます。Xの画面で Ctrl+V を押すと画像が付きます。API料金はかかりません。"
      : "The button copies the image and opens X with the text filled in. Press Ctrl+V on X to attach it. This does not use the paid API.";
  }
  if (imageCopy === "copied") {
    return isJapan
      ? "画像をコピーしました。Xの投稿画面で Ctrl+V を押してからポストしてください。"
      : "Image copied. Press Ctrl+V in X's compose box, then Post.";
  }
  if (imageCopy === "failed") {
    return isJapan
      ? "画像の自動コピーはできませんでした。左の画像を右クリックしてコピーし、Xの投稿画面に貼り付けてください。"
      : "Automatic copy failed. Right-click the image, copy it, and paste it into X.";
  }
  if (imageCopy === "none") {
    return isJapan
      ? "この商品の画像はありません。文面だけXに開いています。"
      : "This paddle has no image. X is open with the text only.";
  }
  return isJapan
    ? "画像をコピーしています。完了したらXが開きます。"
    : "Copying the image. X will open when it finishes.";
}
