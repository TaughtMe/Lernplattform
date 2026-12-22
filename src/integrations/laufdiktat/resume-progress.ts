import type { LiveTrace } from "./live-trace";
import type { LiveProgress } from "./room-api";

/**
 * Womit ein Kind nach dem Neuladen weitermacht. Kam der letzte Fortschritt
 * wegen einer Störung nicht beim Server an, ist der lokale Schnappschuss
 * weiter: Dann gilt er und wird nachgesendet (`unsent`). Der Schnappschuss
 * zählt nur für denselben Teilnehmer; entfernt die Lehrkraft ein Gerät, beginnt
 * der nächste Beitritt von vorn.
 */
export function resumeProgress(
  server: LiveProgress | null,
  trace: LiveTrace | undefined,
  participantKey: string,
  wordCount: number,
): { progress: LiveProgress | null; unsent: boolean } {
  if (!trace || trace.participantKey !== participantKey || server?.finished)
    return { progress: server, unsent: false };
  // Nach der letzten richtigen Antwort steht der Schnappschuss kurz hinter dem
  // letzten Wort, noch ohne `finished`.
  const finished = trace.finished || trace.currentIndex >= wordCount;
  const currentIndex = Math.min(trace.currentIndex, wordCount - 1);
  if (!finished && currentIndex <= (server?.currentIndex ?? 0))
    return { progress: server, unsent: false };
  return {
    progress: {
      currentIndex,
      peeks: Math.max(trace.peeks, server?.peeks ?? 0),
      attempts: Math.max(trace.attempts, server?.attempts ?? 0),
      errors: Math.max(trace.errors, server?.errors ?? 0),
      finished,
      durationMs: trace.durationMs ?? server?.durationMs,
      wordErrors: trace.wordErrors,
      ...(Object.keys(trace.firstWrongAnswers).length > 0
        ? { firstWrongAnswers: trace.firstWrongAnswers }
        : {}),
    },
    unsent: true,
  };
}
