import type { ExerciseCard } from "./exercise-card";
import type { LearningEventV1 } from "./learning-bundle";
import type { WordRoundRecord } from "./word-store-progress";

/**
 * „Erledigt“ aus gezählten Runden (L25-5, Entscheidung 62): Wie viele Runden
 * der Übung eines Auftrags hat das Kind seit `since` vollständig gespielt?
 * Rein; die Daten liest der Aufrufer (Wortspeicher-Runden, Lernereignisse).
 */

function sameSet<T>(left: readonly T[], right: readonly T[]) {
  const a = new Set(left);
  const b = new Set(right);
  return a.size === b.size && [...a].every((value) => b.has(value));
}

/** Passt eine Kopfrechen-Einstellung zur Übung des Auftrags? */
function mathMatches(
  card: Extract<ExerciseCard, { kind: "kopfrechnen" }>,
  options: NonNullable<LearningEventV1["math"]>["options"],
) {
  if ("mathKinds" in card) {
    return (
      options.kinds !== undefined && sameSet(options.kinds, card.mathKinds)
    );
  }
  return (
    (options.kinds === undefined || options.kinds.length === 0) &&
    options.maxValue === card.max &&
    sameSet(options.operations, card.operations)
  );
}

export function countAssignmentRounds(input: {
  exercise: ExerciseCard;
  /** Nur Runden ab diesem Zeitpunkt zählen (Ausgabe des Auftrags). */
  since: string;
  wordRounds?: readonly WordRoundRecord[];
  events?: readonly LearningEventV1[];
}): number {
  const { exercise, since } = input;
  if (exercise.kind === "wortbox") {
    return (input.wordRounds ?? []).filter(
      (round) =>
        round.boxId === exercise.collectionId &&
        round.stage === exercise.stage &&
        round.completedAt >= since,
    ).length;
  }
  // Kopfrechnen: eine Runde zählt, wenn sie so viele richtige Antworten hat,
  // wie ihre Einstellung Aufgaben vorsah, alle nach `since`. Nur eine richtige
  // Antwort führt zur nächsten Aufgabe; Fehlversuche zählen deshalb nicht.
  const rounds = new Map<string, { count: number; answers: number }>();
  for (const event of input.events ?? []) {
    const math = event.math;
    if (!math || !event.roundId || event.occurredAt < since) continue;
    if (!mathMatches(exercise, math.options)) continue;
    if (event.assessment.knowledge !== "correct") continue;
    const entry = rounds.get(event.roundId) ?? {
      count: math.options.count,
      answers: 0,
    };
    entry.answers += 1;
    rounds.set(event.roundId, entry);
  }
  return [...rounds.values()].filter((round) => round.answers >= round.count)
    .length;
}
