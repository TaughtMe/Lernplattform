"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ownAvatar } from "../../src/domain/companion/avatar";
import {
  defaultCompanion,
  growthOf,
  type OwnCompanion,
  type OwnGrowth,
} from "../../src/domain/companion/own-companion";
import {
  EMPTY_HISTORY,
  type PracticeHistory,
} from "../../src/domain/companion/practice-history";
import {
  loadPracticeHistory,
  ownCompanionRepository,
  readOwnCompanion,
} from "../../src/storage/own-companion";
import { useLearnerProfile } from "./use-learner-profile";

export type OwnCompanionState = {
  companion: OwnCompanion;
  history: PracticeHistory;
  growth: OwnGrowth;
  /** Bildtext für `CreatureImage`. */
  avatar: string;
};

/** Zuletzt gelesener Verlauf, damit beim Seitenwechsel kein Bild fehlt. */
let lastHistory: PracticeHistory | null = null;

/** Das eigene Tintenwesen; `null`, bis Profil und Lernverlauf gelesen sind. */
export function useOwnCompanion(): OwnCompanionState | null {
  const profile = useLearnerProfile();
  const stored = useSyncExternalStore(
    ownCompanionRepository.subscribe,
    ownCompanionRepository.snapshot,
    () => null,
  );
  const [history, setHistory] = useState(lastHistory);

  useEffect(() => {
    let active = true;
    loadPracticeHistory()
      .then((loaded) => {
        lastHistory = loaded;
        if (active) setHistory(loaded);
      })
      // Ohne lesbaren Verlauf erscheint das Ei; gespeichert wird hier nichts.
      .catch(() => active && setHistory((current) => current ?? EMPTY_HISTORY));
    return () => {
      active = false;
    };
  }, []);

  const animal = profile?.animal ?? null;
  const ready = profile !== null && history !== null;
  return useMemo(() => {
    if (!ready || !history) return null;
    const companion = readOwnCompanion(stored) ?? defaultCompanion(animal);
    const growth = growthOf(companion, history);
    return {
      companion,
      history,
      growth,
      avatar: ownAvatar(companion, history, growth),
    };
  }, [animal, history, ready, stored]);
}
