import type { LiveProgress } from "./room-api";

export type ProgressDeliveryStatus = "idle" | "saving" | "saved" | "error";

/** Wartezeiten bis zum nächsten eigenen Versuch; die letzte gilt weiter. */
export const PROGRESS_RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 20_000] as const;

/** Ordered writes prevent a slow earlier request overwriting a completed round. Failed
 * writes are repeated on their own until they succeed or the round is left. */
export function createProgressDelivery(
  save: (progress: LiveProgress) => Promise<void>,
  changed: (status: ProgressDeliveryStatus) => void,
) {
  const pending: LiveProgress[] = [];
  let running = false;
  let disposed = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function flush(quiet = false) {
    if (running || disposed || pending.length === 0) return;
    running = true;
    clearTimeout(timer);
    // Eigene Wiederholungen bleiben still: Hinweis und Knopf sollen nicht
    // alle paar Sekunden verschwinden und neu vorgelesen werden.
    if (!quiet) changed("saving");
    try {
      while (pending.length && !disposed) {
        await save(pending[0]!);
        pending.shift();
        failures = 0;
      }
      if (!disposed) changed("saved");
    } catch {
      if (!disposed) {
        changed("error");
        const delay =
          PROGRESS_RETRY_DELAYS_MS[
            Math.min(failures, PROGRESS_RETRY_DELAYS_MS.length - 1)
          ];
        failures += 1;
        timer = setTimeout(() => void flush(true), delay);
      }
    } finally {
      running = false;
    }
  }
  return {
    send(progress: LiveProgress) {
      pending.push({
        ...progress,
        ...(progress.wordErrors
          ? { wordErrors: { ...progress.wordErrors } }
          : {}),
        ...(progress.firstWrongAnswers
          ? { firstWrongAnswers: { ...progress.firstWrongAnswers } }
          : {}),
      });
      void flush();
    },
    retry: () => void flush(),
    dispose() {
      disposed = true;
      clearTimeout(timer);
    },
  };
}
