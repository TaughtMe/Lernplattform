import type { CoreWordsPackage } from "../../content-package";
import { collectEvidence, isSafeObject } from "../../competence-profile";
import {
  mainPhenomenon,
  practiceSpot,
  strategyHint,
} from "../../core-word-practice";
import type { LearningEventV1 } from "../../learning-bundle";
import {
  isLearningWordDue,
  learningWordId,
  type LearningWordProgress,
} from "../../learning-word-progress";
import { CARD_IDS, card, cardTier, type CardId, type CardTier } from "./cards";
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
  return progress.map((entry) => {
    const own = evidence.get(entry.id);
    return {
      wordId: entry.id,
      due: isLearningWordDue(entry, now),
      mistake: own?.lastIncorrect ?? false,
      secure: isSafeObject(entry.box, own),
    };
  });
}

export type CardProgress = { tier: CardTier; secure: number; total: number };

/** Stand der Karten: Jede steigt mit den sicheren Wörtern ihres Pakets. */
export function cardProgress(
  words: readonly PracticeWord[],
  standings: readonly WordStanding[],
): Partial<Record<CardId, CardProgress>> {
  const known = new Map(standings.map((entry) => [entry.wordId, entry]));
  return Object.fromEntries(
    CARD_IDS.flatMap((id) => {
      const { packageId } = card(id);
      if (!packageId) return [];
      const own = words.filter((word) => word.packageId === packageId);
      const total = own.length;
      const secure = own.filter((word) => known.get(word.id)?.secure).length;
      const practised = own.some((word) => known.has(word.id));
      return [
        [id, { tier: cardTier({ practised, secure, total }), secure, total }],
      ];
    }),
  );
}
