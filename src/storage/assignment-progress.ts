import { countAssignmentRounds } from "../domain/assignment-rounds";
import type { ExerciseCard } from "../domain/exercise-card";
import { learningEventV1Schema } from "../domain/learning-bundle";
import { readTolerant } from "../domain/tolerant-read";
import { wordRoundSchema } from "../domain/word-store-progress";
import { PersonalLearningDatabase } from "./personal-learning-events";

/**
 * Gezählte Runden einer Auftrags-Übung (L25-5): liest Wortspeicher-Runden und
 * Lernereignisse des Geräts tolerant und zählt ab `since`. Schreibt nichts.
 */
export function createAssignmentProgressRepository(
  database = new PersonalLearningDatabase(),
) {
  return {
    countRounds: async (exercise: ExerciseCard, since: string) => {
      if (exercise.kind === "wortbox") {
        const rounds = await database.wordRounds.toArray();
        return countAssignmentRounds({
          exercise,
          since,
          wordRounds: readTolerant(wordRoundSchema, rounds, "wordRounds").items,
        });
      }
      const events = await database.learningEvents.toArray();
      return countAssignmentRounds({
        exercise,
        since,
        events: readTolerant(learningEventV1Schema, events, "learningEvents")
          .items,
      });
    },
  };
}
