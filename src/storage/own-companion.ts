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
import { PersonalLearningDatabase } from "./personal-learning-events";

/**
 * Eigener Eintrag neben dem Profil: Das Profil bleibt unverändert, auch wenn
 * eine ältere Fassung der App es wieder liest.
 */
export const OWN_COMPANION_KEY = "lernraum:personal:wesen:v1";
const CHANGE_EVENT = "lernraum-wesen-change";

export function readOwnCompanion(text: string | null): OwnCompanion | null {
  try {
    return (
      ownCompanionSchema.safeParse(JSON.parse(text ?? "null")).data ?? null
    );
  } catch {
    return null;
  }
}

export const ownCompanionRepository = {
  /** Gespeicherter Text; `null` ohne eigene Wahl oder bei gesperrtem Speicher. */
  snapshot(): string | null {
    try {
      return window.localStorage.getItem(OWN_COMPANION_KEY);
    } catch {
      return null;
    }
  },
  /** Wirft, wenn der Speicher gesperrt oder voll ist. */
  save(companion: OwnCompanion) {
    const checked = ownCompanionSchema.parse(companion);
    window.localStorage.setItem(OWN_COMPANION_KEY, JSON.stringify(checked));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  },
  subscribe(listener: () => void) {
    window.addEventListener("storage", listener);
    window.addEventListener(CHANGE_EVENT, listener);
    return () => {
      window.removeEventListener("storage", listener);
      window.removeEventListener(CHANGE_EVENT, listener);
    };
  },
};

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
