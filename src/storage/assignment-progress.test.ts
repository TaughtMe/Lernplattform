import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import type { ExerciseCard } from "../domain/exercise-card";
import { learningEventV1Schema } from "../domain/learning-bundle";
import { optionsForMathTask } from "../domain/math-practice";
import { parseMentalMathTask } from "../domain/mental-math";
import { wordRoundSchema } from "../domain/word-store-progress";
import { createAssignmentProgressRepository } from "./assignment-progress";
import { PersonalLearningDatabase } from "./personal-learning-events";

const databases: PersonalLearningDatabase[] = [];

function createDatabase() {
  const database = new PersonalLearningDatabase(
    `progress-${crypto.randomUUID()}`,
  );
  databases.push(database);
  return database;
}

afterEach(async () => {
  await Promise.all(
    databases.splice(0).map(async (database) => {
      database.close();
      await database.delete();
    }),
  );
});

const SINCE = "2026-11-30T08:00:00.000Z";

function round(id: string, completedAt: string, stage = 3) {
  return wordRoundSchema.parse({
    id,
    boxId: "ck-tz",
    boxTitle: "ck und tz",
    stage,
    startedAt: completedAt,
    completedAt,
    words: [
      {
        word: "Glück",
        firstTry: true,
        attempts: 1,
        usedHelp: false,
        firstResult: "richtig",
      },
    ],
    percent: 100,
  });
}

describe("Runden eines Auftrags aus dem Speicher", () => {
  it("zählt Wortbox-Runden ab der Ausgabe", async () => {
    const database = createDatabase();
    await database.wordRounds.bulkPut([
      round("a", "2026-11-30T09:00:00.000Z"),
      round("b", "2026-11-30T10:00:00.000Z"),
      round("alt", "2026-11-29T10:00:00.000Z"),
      round("andere-stufe", "2026-11-30T10:00:00.000Z", 4),
    ]);
    const exercise: ExerciseCard = {
      kind: "wortbox",
      collectionId: "ck-tz",
      stage: 3,
    };
    const repository = createAssignmentProgressRepository(database);
    expect(await repository.countRounds(exercise, SINCE)).toBe(2);
  });

  it("zählt Kopfrechen-Runden aus Lernereignissen und ignoriert unlesbare Datensätze", async () => {
    const database = createDatabase();
    const task = parseMentalMathTask("38 + 5")!;
    const options = { ...optionsForMathTask(task), count: 2 };
    const events = [0, 1].map((index) =>
      learningEventV1Schema.parse({
        id: `e-${index}`,
        learningObjectId: `aufgabe-${index}`,
        occurredAt: "2026-11-30T09:00:00.000Z",
        source: "lesson",
        learningArea: "mathematics",
        roundId: "runde-1",
        direction: "prompt-to-answer",
        answerMode: "typed",
        help: "none",
        math: { task, options, answer: "43" },
        assessment: {
          knowledge: "correct",
          writing: "not-assessed",
          selfCorrected: false,
        },
      }),
    );
    await database.learningEvents.bulkPut(events);
    await database.learningEvents.put({ id: "kaputt" } as never);
    const exercise = {
      kind: "kopfrechnen",
      operations: options.operations,
      max: options.maxValue,
    } as ExerciseCard;
    const repository = createAssignmentProgressRepository(database);
    expect(await repository.countRounds(exercise, SINCE)).toBe(1);
  });

  it("liefert 0 ohne Daten", async () => {
    const repository = createAssignmentProgressRepository(createDatabase());
    expect(
      await repository.countRounds(
        { kind: "wortbox", collectionId: "ck-tz", stage: 3 },
        SINCE,
      ),
    ).toBe(0);
  });
});
