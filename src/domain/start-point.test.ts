import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { exerciseCardHref, parseMathCardParams } from "./exercise-card";
import { getLearningWordCollection } from "./german-learning-content";
import {
  MATH_LEVELS,
  SPELLING_LEVELS,
  SPELLING_WARM_UP,
  buildMathStartPoint,
  buildSpellingStartPoint,
  isSpellingAnswerCorrect,
  mathSuggestion,
  rateSpellingAnswer,
  spellingSuggestion,
  startPointProgress,
  startPointStartLevel,
  type StartPointAnswer,
  type StartPointProgress,
  type StartPointTask,
} from "./start-point";
import { checkMentalMathAnswer } from "./mental-math";

/**
 * Spielt den Einstieg durch: jede Antwort gehört zur Aufgabe, die gerade
 * gezeigt wird. Liefert die Antworten und die gezeigten Aufgaben.
 */
function play<Payload>(
  tasks: readonly StartPointTask<Payload>[],
  results: readonly boolean[],
) {
  const given: StartPointAnswer[] = [];
  const shown: string[] = [];
  for (const correct of results) {
    const progress = startPointProgress(tasks, given);
    if (progress.status !== "running") break;
    shown.push(progress.next.id);
    given.push({ taskId: progress.next.id, correct });
  }
  return { given, shown, progress: startPointProgress(tasks, given) };
}

function target(progress: StartPointProgress<unknown>) {
  return progress.status === "finished" ? progress.target : null;
}

describe("Startpunkt: gemeinsame Regel (F30-6)", () => {
  const tasks = buildSpellingStartPoint();
  const start = startPointStartLevel(SPELLING_LEVELS.length);

  it("beginnt in der Mitte der Stufen", () => {
    // Acht Stufen ab „Grundlagen“ (I31-6): Start bei „ck oder k“.
    expect(SPELLING_LEVELS[start]?.collectionId).toBe("kern-ck");
    expect(SPELLING_LEVELS[0]?.collectionId).toBe("basics");
    expect(startPointStartLevel(6)).toBe(2);
    expect(startPointStartLevel(9)).toBe(4);
    expect(startPointStartLevel(1)).toBe(0);
  });

  it("zeigt zuerst die Aufwärmaufgabe, auch wenn sie misslingt (I31-8)", () => {
    expect(startPointProgress(tasks, [])).toMatchObject({
      status: "running",
      next: { id: "spelling:warm-up" },
    });
    const { shown } = play(tasks, [false, true]);
    expect(shown).toEqual(["spelling:warm-up", `spelling:${start}:0`]);
  });

  it("steigt nach zwei richtigen Aufgaben eine Stufe höher", () => {
    const { shown, progress } = play(tasks, [true, true, true]);
    expect(shown).toEqual([
      "spelling:warm-up",
      `spelling:${start}:0`,
      `spelling:${start}:1`,
    ]);
    expect(progress).toMatchObject({
      status: "running",
      next: { id: `spelling:${start + 1}:0` },
    });
  });

  it("geht nach einem Fehler bei der ersten Aufgabe abwärts und schlägt die Stufe darüber vor", () => {
    const { shown, progress } = play(tasks, [true, false, true, true]);
    expect(shown).toEqual([
      "spelling:warm-up",
      `spelling:${start}:0`,
      `spelling:${start - 1}:0`,
      `spelling:${start - 1}:1`,
    ]);
    expect(target(progress)).toEqual({ level: start, reason: "stopped" });
  });

  it("endet aufwärts beim ersten Fehler auf einer neuen Stufe", () => {
    const { progress } = play(tasks, [true, true, true, false]);
    expect(target(progress)).toEqual({ level: start + 1, reason: "stopped" });
  });

  it("schlägt bei einem Fehler in der zweiten Aufgabe diese Stufe vor", () => {
    const { progress } = play(tasks, [true, true, false]);
    expect(target(progress)).toEqual({ level: start, reason: "single-error" });
  });

  it("endet auf der untersten Stufe, wenn auch dort die erste Aufgabe misslingt", () => {
    const { progress } = play(tasks, [true, ...Array(start + 1).fill(false)]);
    expect(target(progress)).toEqual({ level: 0, reason: "stopped" });
  });

  it("endet ohne Fehler auf der obersten Stufe", () => {
    const { progress } = play(
      tasks,
      tasks.map(() => true),
    );
    expect(target(progress)).toEqual({
      level: SPELLING_LEVELS.length - 1,
      reason: "all-correct",
    });
  });

  it("zählt richtige Antworten mit der Aufwärmaufgabe und ignoriert Antworten nach dem Ende", () => {
    const { given, progress } = play(tasks, [true, true, false]);
    expect(progress).toMatchObject({ answered: 3, correct: 2 });
    const extra = [...given, { taskId: "extra", correct: true }];
    expect(startPointProgress(tasks, extra)).toMatchObject({ answered: 3 });
  });

  it("endet für jede Antwortfolge nach höchstens elf Aufgaben mit einer gültigen Stufe", () => {
    for (const subject of [tasks, buildMathStartPoint()] as const) {
      const levels = new Set(subject.map((task) => task.level)).size - 1;
      fc.assert(
        fc.property(
          fc.array(fc.boolean(), { minLength: 30, maxLength: 30 }),
          (results) => {
            const { progress } = play<unknown>(subject, results);
            expect(progress.status).toBe("finished");
            expect(progress.answered).toBeLessThanOrEqual(
              1 + 2 * Math.max(levels - startPointStartLevel(levels), 0) + 1,
            );
            const found = target(progress)!;
            expect(found.level).toBeGreaterThanOrEqual(0);
            expect(found.level).toBeLessThan(levels);
          },
        ),
      );
    }
  });
});

describe("Startpunkt: Rechtschreibung", () => {
  const tasks = buildSpellingStartPoint();

  it("nimmt jedes Wort aus der Wortbox seiner Stufe, auch das Aufwärmwort", () => {
    for (const level of SPELLING_LEVELS) {
      const collection = getLearningWordCollection(level.collectionId);
      expect(collection, level.collectionId).toBeDefined();
      for (const word of level.words) {
        expect(collection!.words, word).toContain(word);
      }
    }
    expect(
      getLearningWordCollection(SPELLING_WARM_UP.collectionId)!.words,
    ).toContain(SPELLING_WARM_UP.word);
    expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length);
  });

  it("zählt Kleinschreibung für den Vorschlag als richtig", () => {
    expect(rateSpellingAnswer("Sonne", "Sonne")).toEqual({
      correct: true,
      caseSlip: false,
    });
    expect(rateSpellingAnswer("Sonne", "sonne")).toEqual({
      correct: true,
      caseSlip: true,
    });
    expect(rateSpellingAnswer("Sonne", "sone").correct).toBe(false);
    // Gespeichert wird weiter streng, wie im Wortspeicher.
    expect(isSpellingAnswerCorrect("Sonne", "sonne")).toBe(false);
  });

  it("hat noch keinen Vorschlag, solange der Einstieg läuft", () => {
    expect(spellingSuggestion(tasks, [])).toBeNull();
    expect(spellingSuggestion(tasks, play(tasks, [true]).given)).toBeNull();
  });

  it("schlägt Wortbox und Merkstufe nach dem Grund vor", () => {
    expect(
      spellingSuggestion(tasks, play(tasks, [true, false, true, true]).given),
    ).toEqual({
      subject: "spelling",
      collectionId: "kern-ck",
      collectionTitle: "ck oder k",
      stage: 2,
      reason: "stopped",
    });
    expect(
      spellingSuggestion(tasks, play(tasks, [true, true, false]).given),
    ).toMatchObject({ collectionId: "kern-ck", stage: 4 });
    expect(
      spellingSuggestion(
        tasks,
        play(
          tasks,
          tasks.map(() => true),
        ).given,
      ),
    ).toMatchObject({ collectionId: "kern-s-laut", stage: 6 });
  });
});

describe("Startpunkt: Kopfrechnen (MA-4)", () => {
  const tasks = buildMathStartPoint();

  it("hat feste Aufgaben: eine Aufwärmaufgabe und zwei verschiedene je Stufe", () => {
    expect(tasks).toHaveLength(1 + MATH_LEVELS.length * 2);
    expect(tasks).toEqual(buildMathStartPoint());
    for (let level = 0; level < MATH_LEVELS.length; level += 1) {
      const own = tasks.filter((task) => task.level === level);
      expect(own).toHaveLength(2);
      expect(new Set(own.map((task) => task.payload.task.source)).size).toBe(2);
    }
  });

  it("lässt jede Aufgabe mit ihrem Ergebnis gelten", () => {
    for (const { payload } of tasks) {
      expect(
        checkMentalMathAnswer(
          payload.task,
          String(payload.task.answer).replace(".", ","),
        ),
      ).toBe(true);
    }
  });

  it("hält Grundschulaufgaben im eingestellten Zahlenraum und bei der Rechenart", () => {
    for (const { level, payload } of tasks) {
      if (level < 0) continue;
      const { practice, id } = MATH_LEVELS[level]!;
      expect(payload.levelId).toBe(id);
      if ("mathKinds" in practice) {
        expect(payload.task.kind).toBe(practice.mathKinds[0]);
        continue;
      }
      expect(practice.operations).toContain(payload.task.operation);
      expect(payload.task.answer).toBeGreaterThanOrEqual(0);
      expect(payload.task.answer).toBeLessThanOrEqual(practice.max);
    }
  });

  it("geht beim Zehnerübergang wirklich über den Zehner", () => {
    const bis20 = tasks.filter((task) => task.payload.levelId === "bis-20");
    expect(bis20.map((task) => task.payload.task.prompt)).toEqual([
      "8 + 7",
      "13 − 6",
    ]);
  });

  it("schreibt große Zahlen mit Tausenderabstand", () => {
    const big = tasks.find((task) => task.payload.levelId === "grosse-zahlen");
    expect(big!.payload.task.prompt).toMatch(/^3\s700 \+ 2\s500$/u);
  });

  it("stellt die vorgeschlagene Übung über die Adresse ein (L25-2)", () => {
    for (const level of MATH_LEVELS) {
      const href = exerciseCardHref(
        { kind: "kopfrechnen", ...level.practice },
        "startpunkt",
      );
      const preset = parseMathCardParams(
        new URL(href, "https://lernraum.test").searchParams,
      );
      expect(preset, level.id).toEqual(
        "mathKinds" in level.practice
          ? { mathKinds: [...level.practice.mathKinds] }
          : {
              operations: [...level.practice.operations],
              max: level.practice.max,
            },
      );
    }
  });

  it("schlägt nach Fehlern in der Mitte die Stufe vor, an der es hakte", () => {
    // Aufwärmen, bis 1000 falsch, Geteilt falsch, Mal falsch, bis 100 richtig.
    const { given } = play(tasks, [true, false, false, false, true, true]);
    expect(mathSuggestion(tasks, given)).toEqual({
      subject: "math",
      levelId: "mal",
      label: "Mal-Aufgaben (Einmaleins)",
      practice: { operations: ["multiply"], max: 100 },
      reason: "stopped",
    });
  });

  it("führt Jugendliche ohne Fehler bis zu den Mittelschul-Arten", () => {
    expect(mathSuggestion(tasks, [])).toBeNull();
    const { given } = play(
      tasks,
      tasks.map(() => true),
    );
    expect(mathSuggestion(tasks, given)).toMatchObject({
      levelId: "negativ",
      practice: { mathKinds: ["negative"] },
      reason: "all-correct",
    });
  });
});
