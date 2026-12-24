"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  DUNGEON_ROUND_PREFIX,
  coinBalance,
  type CoinBalance,
} from "../../../../src/domain/companion/dungeon/coins";
import {
  NEW_DUNGEON,
  enterDungeon,
  playDungeon,
  withSpecies,
  type DungeonProgress,
} from "../../../../src/domain/companion/dungeon/progress";
import type {
  RunAction,
  RunAnswer,
} from "../../../../src/domain/companion/dungeon/run";
import {
  TASK_FORMS,
  type PracticeWord,
} from "../../../../src/domain/companion/dungeon/tasks";
import {
  cardLevels,
  cardProgress,
  starterWords,
} from "../../../../src/domain/companion/dungeon/words";
import { ownedAddons } from "../../../../src/domain/companion/finds";
import { localDayKey } from "../../../../src/domain/local-day";
import {
  dungeonRepository,
  loadDungeonLearning,
  type DungeonLearning,
} from "../../../../src/storage/dungeon";
import { subscribePracticeHistory } from "../../../../src/storage/own-companion";
import { createLearningWordProgressRepository } from "../../../../src/storage/personal-learning-events";
import type { OwnCompanionState } from "../../../ui/use-own-companion";
import type { Turn } from "../../../views/dungeon/battle-view";

const NOT_SAVED =
  "Das wurde nicht gespeichert: Der Speicher ist voll oder gesperrt.";
const ANSWER_NOT_SAVED =
  "Deine Antwort konnte gerade nicht gespeichert werden. Du kannst trotzdem weitermachen.";

const QUIET: Turn = { id: 0, events: [] };

function useLearning(): DungeonLearning | null {
  const [learning, setLearning] = useState<DungeonLearning | null>(null);
  useEffect(() => {
    let latest = 0;
    const load = () => {
      const request = ++latest;
      loadDungeonLearning().then(
        (loaded) => request === latest && setLearning(loaded),
        // Ohne lesbaren Lernverlauf gibt es keine Münzen, aber den ersten Lauf.
        () =>
          request === latest &&
          setLearning(
            (old) =>
              old ?? {
                today: localDayKey(new Date()),
                coinSteps: [],
                standings: [],
              },
          ),
      );
    };
    load();
    const stop = subscribePracticeHistory(load);
    return () => {
      latest = -1;
      stop();
    };
  }, []);
  return learning;
}

/** Speichert eine Antwort als freies Üben: Die Box steigt dadurch nie. */
function recordAnswer(
  store: ReturnType<typeof createLearningWordProgressRepository>,
  roundId: string,
  { word, form, correct, first }: RunAnswer,
): Promise<void> {
  const { written } = TASK_FORMS[form];
  return store.recordAttempt({
    words: [word],
    correct,
    usedHelp: false,
    selfCorrected: false,
    stage: written ? 4 : 2,
    answerMode: written ? "typed" : "choice",
    mode: "free",
    firstAttempt: first,
    roundId: DUNGEON_ROUND_PREFIX + roundId,
    attemptId: crypto.randomUUID(),
  });
}

export type DungeonGame = {
  progress: DungeonProgress;
  balance: CoinBalance;
  /** Die Truhe von heute ist schon geöffnet. */
  chestToday: boolean;
  cards: ReturnType<typeof cardProgress>;
  turn: Turn;
  error: string | undefined;
  enter: (code: string | null) => void;
  /** Meldet, ob der Schritt gespeichert ist. */
  act: (action: RunAction, seconds?: number) => boolean;
  leave: () => void;
};

/** Spielstand, Münzen und Schritte im Dungeon; `null` beim Laden. */
export function useDungeon(
  words: readonly PracticeWord[],
  own: OwnCompanionState,
): DungeonGame | null {
  const learning = useLearning();
  const stored = useSyncExternalStore(
    dungeonRepository.subscribe,
    dungeonRepository.snapshot,
    () => null,
  );
  const { species } = own.companion;
  const progress = useMemo(
    () => withSpecies(dungeonRepository.read(stored) ?? NEW_DUNGEON, species),
    [stored, species],
  );
  const store = useRef<ReturnType<
    typeof createLearningWordProgressRepository
  > | null>(null);
  const [turn, setTurn] = useState(QUIET);
  const [error, setError] = useState<string>();
  const wordMap = useMemo(
    () => new Map(words.map((word) => [word.id, word])),
    [words],
  );
  const cards = useMemo(
    () => cardProgress(words, learning?.standings ?? []),
    [words, learning],
  );
  if (!learning) return null;
  const { coinSteps, standings } = learning;

  /** Der gespeicherte Stand gilt, auch wenn ein anderer Tab ihn änderte. */
  const current = () =>
    withSpecies(
      dungeonRepository.read(dungeonRepository.snapshot()) ?? NEW_DUNGEON,
      species,
    );
  function save(next: DungeonProgress): boolean {
    try {
      dungeonRepository.save(next);
      setError(undefined);
      return true;
    } catch {
      setError(NOT_SAVED);
      return false;
    }
  }

  return {
    progress,
    balance: coinBalance(coinSteps, progress.spent),
    chestToday: progress.lastChestDay === learning.today,
    cards,
    turn,
    error,
    enter(code) {
      const before = current();
      const next = enterDungeon(before, {
        id: crypto.randomUUID(),
        code,
        coins: coinBalance(coinSteps, before.spent).coins,
        species,
        levels: own.growth.levels,
        cards: cardLevels(cards),
        now: new Date().toISOString(),
        seed: Date.now(),
      });
      if (next && save(next)) setTurn(QUIET);
    },
    act(action, seconds) {
      const before = current();
      const { progress: next, step } = playDungeon(
        before,
        action,
        {
          words: wordMap,
          standings,
          starters: starterWords(words),
          levels: cardLevels(cards),
          today: localDayKey(new Date()),
          owned: ownedAddons(own.companion, before.treasures),
          round: own.growth.round,
        },
        seconds,
      );
      if (!step || !save(next)) return false;
      setTurn((last) => ({ id: last.id + 1, events: step.events }));
      if (step.answer) {
        store.current ??= createLearningWordProgressRepository();
        recordAnswer(store.current, step.run.id, step.answer).catch(() =>
          setError(ANSWER_NOT_SAVED),
        );
      }
      return true;
    },
    leave() {
      save({ ...current(), run: null });
    },
  };
}
