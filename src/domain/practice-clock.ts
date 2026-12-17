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
  /**
   * Adresse, die die Uhr gestartet hat. Dieselbe Adresse startet sie nicht
   * noch einmal (Neuladen nach dem Ende oder nach „Uhr beenden“).
   */
  source: string;
  /** Mit „Uhr beenden“ oder „Fertig“ abgeschaltet. */
  stopped: boolean;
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

export function startClock(
  minutes: number,
  now: number,
  source: string,
): PracticeClock {
  return { minutes, endsAt: now + minutes * 60_000, source, stopped: false };
}

/**
 * Startet `?uhr=` eine neue Uhr? Nur, wenn keine Uhr läuft und diese Adresse
 * nicht schon eine gestartet hat.
 */
export function shouldStartClock(
  current: PracticeClock | null,
  source: string,
  now: number,
) {
  if (!current) return true;
  if (current.source === source) return false;
  return current.stopped || remainingMinutes(current, now) === 0;
}

/** Prüft einen gelesenen Wert; Unsinn ergibt `null`. */
export function readClock(value: unknown): PracticeClock | null {
  if (!value || typeof value !== "object") return null;
  const { minutes, endsAt, source, stopped } = value as Partial<PracticeClock>;
  if (
    typeof minutes !== "number" ||
    typeof endsAt !== "number" ||
    typeof source !== "string" ||
    typeof stopped !== "boolean" ||
    parseClockParam(String(minutes)) === undefined ||
    !Number.isFinite(endsAt)
  ) {
    return null;
  }
  return { minutes, endsAt, source, stopped };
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
