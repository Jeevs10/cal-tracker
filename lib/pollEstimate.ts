/** Polls a `/api/.../estimate/[id]` endpoint (see app/api/food/estimate/[id]/route.ts) until done/error/timeout. */
export async function pollForEstimate<T>(url: string, onStatus?: (note: string) => void): Promise<T> {
  const startedAt = Date.now();
  const timeoutMs = 120_000;

  while (Date.now() - startedAt < timeoutMs) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const res = await fetch(url);
    const data = await res.json();

    if (data.status === "done") return data.estimate as T;
    if (data.status === "error") throw new Error(data.error || "The listener failed to produce an estimate.");
    if (data.status === "processing") onStatus?.("Claude Code is working on it…");
  }

  throw new Error("Timed out waiting for the local listener. Is `npm run listener` running?");
}
