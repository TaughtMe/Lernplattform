/**
 * Countdown „3, 2, 1“ beim Start einer Live-Runde (M24-1): auf der Tafel und
 * auf den Schülergeräten. Rein zur Ansicht; nichts wird gespeichert.
 */

/** Dauer des Countdowns: „3“, „2“, „1“, je eine Sekunde. */
export const START_COUNTDOWN_SECONDS = 3;

const COUNTDOWN_MS = START_COUNTDOWN_SECONDS * 1000;

/** Verbleibende Zahl (3, 2, 1) oder 0, wenn kein Countdown läuft. */
export function countdownLeft(startedAt: number | undefined, now: number) {
  if (startedAt === undefined) return 0;
  const left = START_COUNTDOWN_SECONDS - Math.floor((now - startedAt) / 1000);
  return Math.min(START_COUNTDOWN_SECONDS, Math.max(0, left));
}

/**
 * Startzeit des Countdowns auf einem Schülergerät. `startedAt` stammt von der
 * Uhr des Lehrergeräts, `seenAt` ist der Moment, in dem dieses Gerät die Runde
 * sieht. Ohne Startzeit (ältere Lehrer-App) oder wenn die Runde schon länger
 * als drei Sekunden läuft (spätes Beitreten, Neuladen), gibt es keinen
 * Countdown. Geht die Geräteuhr nach, zählt das Gerät ab `seenAt` volle drei
 * Sekunden, statt ewig „3“ zu zeigen.
 */
export function deviceCountdownStart(
  startedAt: number | undefined,
  seenAt: number,
): number | undefined {
  if (startedAt === undefined) return undefined;
  const elapsed = seenAt - startedAt;
  if (elapsed >= COUNTDOWN_MS) return undefined;
  return elapsed < 0 ? seenAt : startedAt;
}
