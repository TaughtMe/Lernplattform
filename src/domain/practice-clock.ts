/**
 * „Üben mit Uhr“ (L25-1, Entscheidung 90): Das Kind wählt auf „Lernen“ ein
 * Fach, der Startpunkt stellt die Übung ein, dann läuft eine Uhr mit 10
 * Minuten. Die Uhr unterbricht nichts: Ist die Zeit um, sagt sie es, und die
 * laufende Runde darf zu Ende gehen. Rein und ohne Speicherzugriff.
 */

/** Vorgabe in Minuten (E2-1: 10 statt 20). */
export const PRACTICE_CLOCK_MINUTES = 10;
/** Erlaubte Dauer über `?uhr=` in Minuten. */
export const PRACTICE_CLOCK_MAX_MINUTES = 30;

export type PracticeClock = {
  /** Gesamtdauer in Minuten. */
  minutes: number;
  /** Ende als Zeitstempel in Millisekunden. */
  endsAt: number;
};

/** `?uhr=` der Adresse: ganze Minuten von 1 bis 30, sonst `undefined`. */
export function parseClockParam(
  raw: string | null | undefined,
): number | undefined {
  if (!raw || !/^\d{1,2}$/.test(raw)) return undefined;
  const minutes = Number(raw);
  return minutes >= 1 && minutes <= PRACTICE_CLOCK_MAX_MINUTES
    ? minutes
    : undefined;
}

export function startClock(minutes: number, now: number): PracticeClock {
  return { minutes, endsAt: now + minutes * 60_000 };
}

/** Prüft einen gelesenen Wert; Unsinn ergibt `null`. */
export function readClock(value: unknown): PracticeClock | null {
  if (!value || typeof value !== "object") return null;
  const { minutes, endsAt } = value as Partial<PracticeClock>;
  if (
    typeof minutes !== "number" ||
    typeof endsAt !== "number" ||
    parseClockParam(String(minutes)) === undefined ||
    !Number.isFinite(endsAt)
  ) {
    return null;
  }
  return { minutes, endsAt };
}

/** Restliche Minuten, aufgerundet; 0 heißt: Zeit ist um. */
export function remainingMinutes(clock: PracticeClock, now: number) {
  return Math.max(0, Math.ceil((clock.endsAt - now) / 60_000));
}

/** Text für das Kind, ohne Sekunden (ruhig, kein Druck). */
export function clockText(clock: PracticeClock, now: number) {
  const left = remainingMinutes(clock, now);
  if (left === 0) {
    return `Deine ${clock.minutes} Minuten sind um. Gut gemacht! Du kannst die Runde noch zu Ende machen.`;
  }
  return left === 1 ? "Noch 1 Minute" : `Noch ${left} Minuten`;
}
