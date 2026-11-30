import { describe, expect, it } from "vitest";
import { countAssignmentRounds } from "./assignment-rounds";
import { learningEventV1Schema, type LearningEventV1 } from "./learning-bundle";
import { parseMentalMathTask } from "./mental-math";
import { optionsForMathTask, type MathOptions } from "./math-practice";
import type { WordRoundRecord } from "./word-store-progress";

const SINCE = "2026-11-30T08:00:00.000Z";

function wordRound(
  input: Partial<WordRoundRecord> & { completedAt: string },
): WordRoundRecord {
  return {
    id: `r-${input.completedAt}-${input.stage ?? 3}`,
    boxId: "ck-tz",
    boxTitle: "ck und tz",
    stage: 3,
    startedAt: input.completedAt,
    words: [{ word: "Glück", firstResult: "richtig" }],
    percent: 100,
    ...input,
  } as WordRoundRecord;
}

const task = parseMentalMathTask("38 + 5")!;

function mathEvents(
  round: string,
  answers: number,
  options: Partial<MathOptions>,
  at = "2026-11-30T09:00:00.000Z",
  knowledge: "correct" | "incorrect" = "correct",
): LearningEventV1[] {
  return Array.from({ length: answers }, (_, index) =>
    learningEventV1Schema.parse({
      id: `${round}-${index}`,
      learningObjectId: `aufgabe-${index}`,
      occurredAt: at,
      source: "lesson",
      learningArea: "mathematics",
      roundId: round,
      direction: "prompt-to-answer",
      answerMode: "typed",
      help: "none",
      math: {
        task,
        options: { ...optionsForMathTask(task), count: 3, ...options },
        answer: "43",
      },
      assessment: {
        knowledge,
        writing: "not-assessed",
        selfCorrected: false,
      },
    }),
  );
}

describe("Auftrag: Runden zählen (L25-5)", () => {
  it("zählt Wortspeicher-Runden derselben Wortbox und Stufe seit der Ausgabe", () => {
    const rounds = [
      wordRound({ completedAt: "2026-11-30T09:00:00.000Z" }),
      wordRound({ completedAt: "2026-11-30T10:00:00.000Z" }),
      // Andere Stufe, andere Wortbox, vor der Ausgabe: zählen nicht.
      wordRound({ completedAt: "2026-11-30T09:30:00.000Z", stage: 2 }),
      wordRound({ completedAt: "2026-11-30T09:40:00.000Z", boxId: "long-i" }),
      wordRound({ completedAt: "2026-11-29T09:00:00.000Z" }),
    ];
    expect(
      countAssignmentRounds({
        exercise: { kind: "wortbox", collectionId: "ck-tz", stage: 3 },
        since: SINCE,
        wordRounds: rounds,
      }),
    ).toBe(2);
  });

  it("zählt nur vollständige Kopfrechen-Runden mit passender Einstellung", () => {
    const exercise = {
      kind: "kopfrechnen",
      operations: ["add", "subtract"],
      max: 100,
    } as const;
    const events = [
      ...mathEvents("voll", 3, {
        operations: ["subtract", "add"],
        maxValue: 100,
      }),
      ...mathEvents("halb", 2, {
        operations: ["add", "subtract"],
        maxValue: 100,
      }),
      ...mathEvents("anders", 3, { operations: ["add"], maxValue: 100 }),
      ...mathEvents(
        "frueher",
        3,
        { operations: ["add", "subtract"], maxValue: 100 },
        "2026-11-29T09:00:00.000Z",
      ),
    ];
    expect(countAssignmentRounds({ exercise, since: SINCE, events })).toBe(1);
  });

  it("zählt Runden mit Mittelschul-Arten nur bei denselben Arten", () => {
    const events = [
      ...mathEvents("arten", 3, { kinds: ["decimal", "tens"] }),
      ...mathEvents("eine", 3, { kinds: ["tens"] }),
    ];
    expect(
      countAssignmentRounds({
        exercise: { kind: "kopfrechnen", mathKinds: ["tens", "decimal"] },
        since: SINCE,
        events,
      }),
    ).toBe(1);
  });

  it("zählt Fehlversuche einer abgebrochenen Runde nicht als Aufgaben", () => {
    const exercise = {
      kind: "kopfrechnen",
      operations: ["add"],
      max: 100,
    } as const;
    const options = { operations: ["add"], maxValue: 100 } as const;
    const events = [
      // Eine richtige Antwort, dann drei Fehlversuche an der zweiten Aufgabe.
      ...mathEvents("abgebrochen", 1, { ...options, operations: ["add"] }),
      ...mathEvents(
        "abgebrochen",
        3,
        { ...options, operations: ["add"] },
        undefined,
        "incorrect",
      ).map((event, index) => ({ ...event, id: `falsch-${index}` })),
    ];
    expect(countAssignmentRounds({ exercise, since: SINCE, events })).toBe(0);
  });
});
