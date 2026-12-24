import { coinSteps, type CoinStep } from "../domain/companion/dungeon/coins";
import {
  dungeonProgressSchema,
  type DungeonProgress,
} from "../domain/companion/dungeon/progress";
import type { WordStanding } from "../domain/companion/dungeon/tasks";
import { wordStandings } from "../domain/companion/dungeon/words";
import { learningEventV1Schema } from "../domain/learning-bundle";
import { localDayKey } from "../domain/local-day";
import { readTolerant } from "../domain/tolerant-read";
import { DUNGEON_KEY } from "./local-data-boundaries";
import { localEntry } from "./local-entry";
import {
  PersonalLearningDatabase,
  createLearningWordProgressRepository,
} from "./personal-learning-events";

export const dungeonRepository = localEntry<DungeonProgress>(
  DUNGEON_KEY,
  "lernraum-dungeon-change",
  dungeonProgressSchema,
);

/** Was der Dungeon aus dem Lernverlauf braucht. */
export type DungeonLearning = {
  /** Lokaler Tag beim Laden, `JJJJ-MM-TT`. */
  today: string;
  coinSteps: CoinStep[];
  standings: WordStanding[];
};

export async function loadDungeonLearning(
  database = new PersonalLearningDatabase(),
): Promise<DungeonLearning> {
  try {
    const events = readTolerant(
      learningEventV1Schema,
      await database.learningEvents.toArray(),
      "learningEvents",
    ).items;
    const words = await createLearningWordProgressRepository(database).list();
    const now = new Date();
    return {
      today: localDayKey(now),
      coinSteps: coinSteps(events),
      standings: wordStandings(words, events, now.toISOString()),
    };
  } finally {
    database.close();
  }
}
