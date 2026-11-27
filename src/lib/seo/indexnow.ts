export interface IndexNowSubmitResult {
  ok: boolean;
  status: number;
  urlCount: number;
  error?: string;
}

/** Legacy path; canonical verification file is `/{key}.txt`. */
export const INDEXNOW_LEGACY_KEY_PATH = "/indexnow-key.txt";

export function getIndexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  return key || null;
}

/** IndexNow verification URL path matching the key filename. */
export function getIndexNowKeyPath(): string {
  const key = getIndexNowKey();
  return key ? `/${key}.txt` : INDEXNOW_LEGACY_KEY_PATH;
}

export async function submitIndexNow(options: {
  host: string;
  key: string;
  urls: string[];
  keyPath?: string;
}): Promise<IndexNowSubmitResult> {
  const keyPath = options.keyPath ?? getIndexNowKeyPath();
  const urlCount = options.urls.length;

  if (urlCount === 0) {
    return { ok: true, status: 0, urlCount: 0 };
  }

  const keyLocation = `https://${options.host}${keyPath}`;

  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: options.host,
        key: options.key,
        keyLocation,
        urlList: options.urls.slice(0, 10_000),
      }),
    });

    const error =
      response.ok || response.status === 202
        ? undefined
        : await response.text().catch(() => response.statusText);

    return {
      ok: response.ok || response.status === 202,
      status: response.status,
      urlCount,
      error,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    return { ok: false, status: 0, urlCount, error: message };
  }
}
