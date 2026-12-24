import Dexie from "dexie";
import {
  ownCompanionSchema,
  type OwnCompanion,
} from "../domain/companion/own-companion";
import {
  practiceHistory,
  type PracticeHistory,
} from "../domain/companion/practice-history";
import { learningEventV1Schema } from "../domain/learning-bundle";
import { readTolerant } from "../domain/tolerant-read";
import { LOCAL_DATA_AREAS } from "./local-data-boundaries";
import { localEntry } from "./local-entry";
import { PersonalLearningDatabase } from "./personal-learning-events";

/**
 * Eigener Eintrag neben dem Profil: Das Profil bleibt unverändert, auch wenn
 * eine ältere Fassung der App es wieder liest.
 */
export const OWN_COMPANION_KEY = "lernraum:personal:wesen:v1";

export const ownCompanionRepository = localEntry<OwnCompanion>(
  OWN_COMPANION_KEY,
  "lernraum-wesen-change",
  ownCompanionSchema,
);

export const readOwnCompanion = ownCompanionRepository.read;

/** Meldet neue Lernereignisse, auch aus anderen Tabs. */
export function subscribePracticeHistory(listener: () => void): () => void {
  const table = `idb://${LOCAL_DATA_AREAS.personal}/learningEvents/`;
  const onChange = (changed: object) => {
    if (Object.keys(changed).some((part) => part.startsWith(table))) listener();
  };
  Dexie.on("storagemutated", onChange);
  return () => Dexie.on.storagemutated.unsubscribe(onChange);
}

/** Liest den Lernverlauf nur; unlesbare Einträge werden übergangen. */
export async function loadPracticeHistory(
  database = new PersonalLearningDatabase(),
): Promise<PracticeHistory> {
  try {
    const { items } = readTolerant(
      learningEventV1Schema,
      await database.learningEvents.toArray(),
      "learningEvents",
    );
    return practiceHistory(items);
  } finally {
    database.close();
  }
}
