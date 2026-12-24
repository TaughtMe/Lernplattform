import type { CoreWordsPackage } from "../../content-package";
import { collectEvidence } from "../../competence-profile";
import {
  mainPhenomenon,
  practiceSpot,
  strategyHint,
} from "../../core-word-practice";
import type { LearningEventV1 } from "../../learning-bundle";
import { localDayKey } from "../../local-day";
import {
  isLearningWordDue,
  learningWordId,
  type LearningWordProgress,
} from "../../learning-word-progress";
import { createWaitlist, doneEvents } from "../practice-history";
import {
  CARD_IDS,
  card,
  cardStanding,
  type CardId,
  type CardLevels,
  type CardStanding,
} from "./cards";
import {
  STRATEGIES,
  type PracticeWord,
  type StrategyId,
  type WordStanding,
} from "./tasks";

/** Verbindet das Spiel mit Kernwörtern und Lernstand des Lernraums. */

const isStrategy = (name: string): name is StrategyId => name in STRATEGIES;

/** Wörter für den Dungeon, leichte Pakete zuerst; die Kennung ist der Lernstand. */
export function dungeonWords(
  packages: readonly CoreWordsPackage[],
): PracticeWord[] {
  const words = new Map<string, PracticeWord>();
  const sorted = [...packages].sort((left, right) =>
    left.stage.localeCompare(right.stage),
  );
  for (const pkg of sorted) {
    const phenomenon = mainPhenomenon(pkg);
    if (!phenomenon) continue;
    for (const entry of pkg.entries) {
      const spot = practiceSpot(entry, phenomenon, "contrast");
      const id = learningWordId(entry.word);
      // Dasselbe Wort steht teils in zwei Paketen; das erste gewinnt.
      if (!spot || words.has(id)) continue;
      const { index, letters, confusion, strategy } = spot;
      words.set(id, {
        id,
        word: entry.word,
        packageId: pkg.id,
        spot: { index, letters, confusion },
        strategy: isStrategy(strategy) ? strategy : undefined,
        hint: strategyHint(spot, entry),
        sentence: entry.sentence,
      });
    }
  }
  return [...words.values()];
}

/**
 * Leichte Pakete für alle, die noch kein Paket geübt haben. In diesen vieren
 * kommt jeder Trick vor, und nicht immer ist die längere Schreibung richtig.
 */
const STARTER_PACKAGES = [
  "de-kern-langes-i",
  "de-kern-doppelkonsonant",
  "de-kern-auslaut",
  "de-kern-umlaut",
];

export function starterWords(words: readonly PracticeWord[]): string[] {
  return words
    .filter(({ packageId }) => STARTER_PACKAGES.includes(packageId))
    .map(({ id }) => id);
}

export function wordStandings(
  progress: readonly LearningWordProgress[],
  events: readonly LearningEventV1[],
  now: string,
): WordStanding[] {
  const evidence = collectEvidence(events);
  const countedBefore = createWaitlist();
  const counted = new Map<string, number>();
  for (const { event, time } of doneEvents(events)) {
    const count = countedBefore(event.learningObjectId, localDayKey(time));
    if (count !== null) counted.set(event.learningObjectId, count + 1);
  }
  const today = localDayKey(now);
  return progress.map((entry) => ({
    wordId: entry.id,
    due: isLearningWordDue(entry, now),
    mistake: evidence.get(entry.id)?.lastIncorrect ?? false,
    counted: counted.get(entry.id) ?? 0,
    resting: countedBefore(entry.id, today) === null,
  }));
}

export type CardProgress = Partial<Record<CardId, CardStanding>>;

/** Level der Karten: Jedes geschaffte Wort ihrer Regel zählt. */
export function cardProgress(
  words: readonly PracticeWord[],
  standings: readonly WordStanding[],
): CardProgress {
  const counted = new Map(standings.map((entry) => [entry.wordId, entry]));
  return Object.fromEntries(
    CARD_IDS.flatMap((id) => {
      const { packageId } = card(id);
      if (!packageId) return [];
      const points = words
        .filter((word) => word.packageId === packageId)
        .reduce((sum, { id }) => sum + (counted.get(id)?.counted ?? 0), 0);
      return [[id, cardStanding(points)]];
    }),
  );
}

export function cardLevels(progress: CardProgress): CardLevels {
  return Object.fromEntries(
    Object.entries(progress).map(([id, { level }]) => [id, level]),
  );
}
