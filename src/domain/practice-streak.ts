import type { LearningEventV1 } from "./learning-bundle";

/**
 * Richtig-Serie und Vergleich mit der letzten Runde (M24-5, Entscheidung 103).
 * Beides belohnt richtiges Antworten, nie Tempo. Es gibt keinen Verlust: Eine
 * beendete Serie verschwindet still, und eine schwächere Runde bleibt ohne
 * Vergleich. Rein und ohne Speicher; alles entsteht aus den Runden, die das
 * Gerät ohnehin speichert.
 */

/** Ab dieser Länge ist die Serie zu sehen. */
export const STREAK_VISIBLE_FROM = 3;

/** „5 richtig in Folge“; kurze Serien bleiben unsichtbar. */
export function streakLabel(count: number): string | undefined {
  return count >= STREAK_VISIBLE_FROM ? `${count} richtig in Folge` : undefined;
}

/** Wie viele Aufgaben zuletzt ohne Unterbrechung auf Anhieb richtig waren. */
export function currentStreak(firstTries: readonly boolean[]): number {
  return firstTries.length - 1 - firstTries.lastIndexOf(false);
}

/** Ergebnis einer Runde für den Vergleich. */
export type RoundTally = {
  /** Aufgaben der Runde. */
  total: number;
  mistakes: number;
  /** Aufgaben mit Hilfe. */
  helped: number;
};

/**
 * Satz zum Vergleich mit der letzten gleichen Runde. Er erscheint nur, wenn
 * die Runde besser war oder wieder fehlerfrei; mehr Hilfe als letztes Mal
 * zählt nicht als Verbesserung.
 */
export function roundComparison(
  current: RoundTally,
  previous: RoundTally | undefined,
): string | undefined {
  if (
    !previous ||
    previous.total !== current.total ||
    current.helped > previous.helped
  ) {
    return undefined;
  }
  const fewer = previous.mistakes - current.mistakes;
  if (fewer > 0) return `${fewer} Fehler weniger als letztes Mal!`;
  return fewer === 0 && current.mistakes === 0
    ? "Wieder ohne Fehler, wie letztes Mal!"
    : undefined;
}

/** Zählt eine Runde aus ihren Lernereignissen; jede Aufgabe endet richtig. */
function tallyEvents(events: readonly LearningEventV1[]): RoundTally {
  const correct = events.filter(
    (event) => event.assessment.knowledge === "correct",
  );
  return {
    total: correct.length,
    mistakes: events.length - correct.length,
    helped: correct.filter((event) => event.help !== "none").length,
  };
}

/**
 * Vergleicht die Runde `roundId` mit der letzten Runde derselben Übung.
 * `exerciseOf` nennt die Übung eines Ereignisses; ohne Übung (`undefined`)
 * gibt es keinen Vergleich. Abgebrochene Runden haben weniger Aufgaben und
 * zählen deshalb nicht.
 */
export function eventRoundComparison(
  events: readonly LearningEventV1[],
  roundId: string,
  exerciseOf: (event: LearningEventV1) => string | undefined,
): string | undefined {
  const own = events.filter((event) => event.roundId === roundId);
  const exercise = own[0] && exerciseOf(own[0]);
  if (exercise === undefined) return undefined;
  const current = tallyEvents(own);

  const rounds = new Map<string, LearningEventV1[]>();
  for (const event of events) {
    if (event.roundId === roundId || exerciseOf(event) !== exercise) continue;
    const round = rounds.get(event.roundId);
    if (round) round.push(event);
    else rounds.set(event.roundId, [event]);
  }
  let latest: { at: string; tally: RoundTally } | undefined;
  for (const round of rounds.values()) {
    const tally = tallyEvents(round);
    if (tally.total !== current.total) continue;
    const at = round.reduce(
      (last, event) => (event.occurredAt > last ? event.occurredAt : last),
      "",
    );
    if (!latest || at > latest.at) latest = { at, tally };
  }
  return roundComparison(current, latest?.tally);
}
