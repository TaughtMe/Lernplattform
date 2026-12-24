import type { LearningEventV1 } from "../../learning-bundle";
import { localDayKey } from "../../local-day";
import { createWaitlist, doneEvents } from "../practice-history";

/**
 * Münzen: Üben öffnet den Dungeon. Eine Münze hat zehn Teile. Gezählt werden
 * geschaffte Aufgaben, keine Minuten und kein Tempo, und dieselbe Aufgabe erst
 * nach der Wartezeit wieder. Vorerst zählt nur Deutsch.
 *
 * Es gibt kein gespeichertes Guthaben: Verdientes folgt aus dem Lernverlauf,
 * gespeichert sind nur die Zeitpunkte, zu denen eine Münze ausgegeben wurde.
 */
export const PARTS_PER_COIN = 10;
export const MAX_COINS = 10;

/** So beginnen die Runden im Dungeon; ihre Aufgaben bringen keine Münzen. */
export const DUNGEON_ROUND_PREFIX = "dungeon-";

/** Schwerere Durchgänge eines Textes bringen mehr. */
const TEXT_PASS_PARTS = [2, 4, 7, 10] as const;

export type CoinStep = { at: string; parts: number };

export function coinSteps(events: readonly LearningEventV1[]): CoinStep[] {
  const countedBefore = createWaitlist();
  return doneEvents(events).flatMap(({ event, time }) => {
    if (
      event.learningArea !== "german" ||
      event.roundId.startsWith(DUNGEON_ROUND_PREFIX)
    ) {
      return [];
    }
    const count = countedBefore(event.learningObjectId, localDayKey(time));
    if (count === null) return [];
    const parts =
      event.source === "textbox"
        ? TEXT_PASS_PARTS[Math.min(count, TEXT_PASS_PARTS.length - 1)]!
        : 1;
    return [{ at: new Date(time).toISOString(), parts }];
  });
}

export type CoinBalance = { coins: number; parts: number };

/** Bei vollem Vorrat verfällt nichts Erspartes; es kommt nur nichts dazu. */
export function coinBalance(
  steps: readonly CoinStep[],
  spent: readonly string[],
): CoinBalance {
  const moves = [
    ...steps,
    ...spent.map((at) => ({ at, parts: -PARTS_PER_COIN })),
  ].sort((left, right) => left.at.localeCompare(right.at));
  const total = moves.reduce(
    (sum, { parts }) =>
      Math.min(MAX_COINS * PARTS_PER_COIN, Math.max(0, sum + parts)),
    0,
  );
  return {
    coins: Math.floor(total / PARTS_PER_COIN),
    parts: total % PARTS_PER_COIN,
  };
}
