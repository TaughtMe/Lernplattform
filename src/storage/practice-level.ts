import { learningEventV1Schema } from "../domain/learning-bundle";
import type { LearningWordStage } from "../domain/learning-word";
import { getLearningWordCollection } from "../domain/german-learning-content";
import {
  levelAfterProbe,
  levelAfterStartPoint,
  levelPosition,
  levelProgress,
  practiceLevelSchema,
  type LevelProgress,
  type PracticeLevel,
} from "../domain/practice-level";
import type { StartPointSubject } from "../domain/start-point";
import { readOneTolerant, readTolerant } from "../domain/tolerant-read";
import { recommendedStage } from "../domain/word-store-progress";
import {
  createLearningWordProgressRepository,
  PersonalLearningDatabase,
} from "./personal-learning-events";

export type PracticeLevelState = {
  level: PracticeLevel;
  progress: LevelProgress;
  /** Rechtschreibung: Merkstufe, auf der die meisten Wörter stehen. */
  reachedStage?: LearningWordStage | undefined;
};

/**
 * Gemerkter Startpunkt je Bereich (Entscheidung 106), Tabelle `practiceLevels`.
 * Ein Schritt, den diese App-Version nicht kennt, gilt als nicht vorhanden; er
 * bleibt gespeichert, bis ein neuer Startpunkt ihn ersetzt.
 */
export function createPracticeLevelRepository(
  database = new PersonalLearningDatabase(),
) {
  const words = createLearningWordProgressRepository(database);

  async function get(subject: StartPointSubject) {
    const level = readOneTolerant(
      practiceLevelSchema,
      await database.practiceLevels.get(subject),
    );
    return level && levelPosition(level) >= 0 ? level : undefined;
  }

  return {
    /** Schritt und Stand für den nächsten; ohne Startpunkt `undefined`. */
    load: async (
      subject: StartPointSubject,
    ): Promise<PracticeLevelState | undefined> => {
      const level = await get(subject);
      if (!level) return undefined;
      const events = readTolerant(
        learningEventV1Schema,
        await database.learningEvents
          .where("occurredAt")
          .above(level.since)
          .toArray(),
        "learningEvents",
      ).items;
      const progress = levelProgress(level, events);
      if (subject === "math") return { level, progress };
      return {
        level,
        progress,
        reachedStage: recommendedStage(
          getLearningWordCollection(level.levelId)?.words ?? [],
          await words.list(),
        ),
      };
    },

    /** Merkt den gefundenen Startpunkt; er hebt nur an. Liefert, was gilt. */
    saveStartPoint: (
      found: Pick<PracticeLevel, "id" | "levelId" | "stage">,
      now = new Date().toISOString(),
    ): Promise<PracticeLevel> =>
      database.transaction("rw", database.practiceLevels, async () => {
        const next = practiceLevelSchema.parse(
          levelAfterStartPoint(await get(found.id), found, now),
        );
        await database.practiceLevels.put(next);
        return next;
      }),

    /**
     * Ergebnis der Probeaufgaben. `from` ist der Stand beim Start der Probe:
     * Ist das Kind schon weiter oder zählt es nach einer Probe in einem
     * zweiten Tab neu, ändert sich nichts.
     */
    saveProbe: (
      input: {
        from: PracticeLevel;
        passed: boolean;
      },
      now = new Date().toISOString(),
    ): Promise<PracticeLevel | undefined> =>
      database.transaction("rw", database.practiceLevels, async () => {
        const current = await get(input.from.id);
        if (
          current?.levelId !== input.from.levelId ||
          current.since !== input.from.since
        ) {
          return current;
        }
        const next = practiceLevelSchema.parse(
          levelAfterProbe(current, input.passed, now),
        );
        await database.practiceLevels.put(next);
        return next;
      }),
  };
}

export type PracticeLevelRepository = ReturnType<
  typeof createPracticeLevelRepository
>;
