const DEFAULT_TIMEOUT_MS = 5000;

export class AsyncTimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label} timed out after ${ms}ms`);
    this.name = "AsyncTimeoutError";
  }
}

export async function withTimeout<T>(
  label: string,
  promise: Promise<T>,
  ms = DEFAULT_TIMEOUT_MS,
  onTimeout: T,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(onTimeout), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}