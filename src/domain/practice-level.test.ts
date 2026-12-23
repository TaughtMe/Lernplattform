import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getLearningWordCollection } from "./german-learning-content";
import { homophoneHint } from "./homophones";
import type { LearningEventV1 } from "./learning-bundle";
import { learningWordId } from "./learning-word-progress";
import { mathFeatureOfTask, type MathOptions } from "./math-practice";
import { parseMentalMathTask } from "./mental-math";
import {
  furtherLevel,
  levelAfterProbe,
  levelAfterStartPoint,
  levelPracticeHref,
  levelProgress,
  levelTitle,
  mathProbe,
  nextLevelId,
  probeResult,
  spellingProbe,
  type PracticeLevel,
} from "./practice-level";
import { MATH_LEVELS, SPELLING_LEVELS } from "./start-point";

const SINCE = "2026-12-23T08:00:00.000Z";
const LATER = "2026-12-23T12:00:00.000Z";
const ck: PracticeLevel = {
  id: "spelling",
  levelId: "kern-ck",
  since: SINCE,
  stage: 2,
};
const bis20: PracticeLevel = { id: "math", levelId: "bis-20", since: SINCE };
const WORDS = getLearningWordCollection("kern-ck")!.words;

let clock = 0;
function at() {
  clock += 1;
  return new Date(Date.parse(SINCE) + clock * 1000).toISOString();
}

function wordEvent(
  word: string,
  correct = true,
  extra: Partial<LearningEventV1> = {},
): LearningEventV1 {
  return {
    id: crypto.randomUUID(),
    learningObjectId: learningWordId(word),
    occurredAt: at(),
    source: "learning-word",
    learningArea: "german",
    roundId: "r1",
    direction: "prompt-to-answer",
    answerMode: "typed",
    help: "none",
    evidence: "recall",
    assessment: {
      knowledge: correct ? "correct" : "incorrect",
      writing: correct ? "correct" : "incorrect",
      selfCorrected: false,
    },
    ...extra,
  };
}

function mathEvent(
  source: string,
  options: Partial<MathOptions> = {},
): LearningEventV1 {
  const task = parseMentalMathTask(source, 0)!;
  return {
    id: crypto.randomUUID(),
    learningObjectId: source,
    occurredAt: at(),
    source: "lesson",
    learningArea: "mathematics",
    roundId: "r1",
    direction: "prompt-to-answer",
    answerMode: "typed",
    help: "none",
    math: {
      task,
      options: {
        operations: ["add", "subtract"],
        minValue: 0,
        maxValue: 20,
        count: 10,
        ...options,
      },
      answer: String(task.answer),
    },
    assessment: {
      knowledge: "correct",
      writing: "not-assessed",
      selfCorrected: false,
    },
  };
}

describe("Startpunkt steigt mit: Zählen", () => {
  it("ist bei neun von zehn verschiedenen Wörtern bereit, bei acht nicht", () => {
    const nine = WORDS.slice(0, 10).map((word, i) => wordEvent(word, i > 0));
    expect(levelProgress(ck, nine)).toEqual({
      counted: 10,
      clean: 9,
      ready: true,
    });
    const eight = WORDS.slice(0, 10).map((word, i) => wordEvent(word, i > 1));
    expect(levelProgress(ck, eight).ready).toBe(false);
    expect(levelProgress(ck, nine.slice(1)).ready).toBe(false);
  });

  it("zählt nur die letzten zehn Wörter und je Wort die letzte Runde", () => {
    const old = WORDS.slice(0, 5).map((word) => wordEvent(word, false));
    const fresh = WORDS.slice(5, 15).map((word) => wordEvent(word));
    expect(levelProgress(ck, [...old, ...fresh]).ready).toBe(true);
    const repaired = [
      wordEvent(WORDS[0]!, false),
      ...WORDS.slice(1, 10).map((word) => wordEvent(word)),
      wordEvent(WORDS[0]!, true, { roundId: "r2" }),
    ];
    expect(levelProgress(ck, repaired).clean).toBe(10);
  });

  it("zählt dasselbe Wort nur einmal und je Runde nur den ersten Versuch", () => {
    const same = Array.from({ length: 12 }, (_, i) =>
      wordEvent("Jacke", true, { roundId: `r${i}` }),
    );
    expect(levelProgress(ck, same).counted).toBe(1);
    const retried = [
      wordEvent("Jacke", false),
      wordEvent("Jacke", true, { evidence: "aided" }),
    ];
    expect(levelProgress(ck, retried)).toMatchObject({ counted: 1, clean: 0 });
  });

  it("lässt Abschreiben, Lücken, andere Wortboxen, Früheres und den Startpunkt weg", () => {
    const ignored = [
      wordEvent("Jacke", true, { evidence: "copy" }),
      wordEvent("Decke", true, { evidence: "recognition" }),
      wordEvent("Katze"),
      wordEvent("Ecke", true, { occurredAt: SINCE }),
      wordEvent("Glocke", true, { roundId: "startpunkt-spelling-1" }),
    ];
    expect(levelProgress(ck, ignored).counted).toBe(0);
    expect(
      levelProgress(ck, [wordEvent("Jacke", true, { help: "hint" })]),
    ).toMatchObject({ counted: 1, clean: 0 });
  });

  it("zählt beim Rechnen nur gleich schwere oder schwerere Einstellungen", () => {
    expect(levelProgress(bis20, [mathEvent("8 + 7")]).counted).toBe(1);
    expect(
      levelProgress(bis20, [mathEvent("47 + 8", { maxValue: 100 })]).counted,
    ).toBe(1);
    for (const easier of [
      { maxValue: 10 },
      { operations: ["add"] },
      { multiplicationTables: [2] },
      { kinds: ["tens"] },
    ] satisfies Partial<MathOptions>[]) {
      expect(levelProgress(bis20, [mathEvent("8 + 7", easier)]).counted).toBe(
        0,
      );
    }
  });

  it("zählt jede gezogene Rechenaufgabe, aber nicht die Versuche nach einem Fehler", () => {
    const wrong = mathEvent("8 + 7");
    wrong.assessment.knowledge = "incorrect";
    const again = mathEvent("8 + 7");
    again.assessment.selfCorrected = true;
    const events = [
      wrong,
      again,
      ...Array(9)
        .fill("9 + 4")
        .map((task) => mathEvent(task)),
    ];
    expect(levelProgress(bis20, events)).toEqual({
      counted: 10,
      clean: 9,
      ready: true,
    });
  });

  it("bietet beim letzten Schritt nichts mehr an", () => {
    const last: PracticeLevel = { ...ck, levelId: "kern-s-laut" };
    const words = getLearningWordCollection("kern-s-laut")!.words;
    const events = words.slice(0, 10).map((word) => wordEvent(word));
    expect(levelProgress(last, events)).toMatchObject({
      clean: 10,
      ready: false,
    });
    expect(nextLevelId(last)).toBeUndefined();
  });
});

describe("Startpunkt steigt mit: Schritt", () => {
  it("rückt nach zwei richtigen Probeaufgaben auf, sonst zählt es neu", () => {
    expect(levelAfterProbe(ck, true, LATER)).toEqual({
      id: "spelling",
      levelId: "kern-tz",
      since: LATER,
      stage: 4,
    });
    expect(levelAfterProbe(ck, false, LATER)).toEqual({ ...ck, since: LATER });
    expect(levelAfterProbe(bis20, true, LATER)).toEqual({
      id: "math",
      levelId: "bis-100",
      since: LATER,
    });
    expect(probeResult([], 2)).toBe("running");
    expect(probeResult([{ correct: true }], 2)).toBe("running");
    expect(probeResult([{ correct: false }], 2)).toBe("failed");
    expect(probeResult([{ correct: true }, { correct: true }], 2)).toBe(
      "passed",
    );
  });

  it("wird durch einen neuen Startpunkt nur angehoben", () => {
    const lower = { id: "spelling", levelId: "basics", stage: 2 } as const;
    const higher = {
      id: "spelling",
      levelId: "kern-umlaut",
      stage: 4,
    } as const;
    expect(levelAfterStartPoint(undefined, lower, LATER)).toEqual({
      ...lower,
      since: LATER,
    });
    expect(levelAfterStartPoint(ck, lower, LATER)).toBe(ck);
    expect(levelAfterStartPoint(ck, higher, LATER).levelId).toBe("kern-umlaut");
    // Ein Schritt, den es nicht mehr gibt, wird ersetzt.
    expect(
      levelAfterStartPoint({ ...ck, levelId: "weg" }, lower, LATER).levelId,
    ).toBe("basics");
  });

  it("behält beim Einspielen den weiteren, bei Gleichstand den neueren Stand", () => {
    const tz = { ...ck, levelId: "kern-tz" };
    expect(furtherLevel(ck, tz)).toBe(tz);
    expect(furtherLevel(tz, ck)).toBe(tz);
    const newer = { ...ck, since: LATER };
    expect(furtherLevel(ck, newer)).toBe(newer);
    expect(furtherLevel(newer, ck)).toBe(newer);
  });

  it("öffnet die Übung eingestellt; die Merkstufe geht nicht zurück", () => {
    expect(levelPracticeHref(ck)).toBe(
      "/frei/german/lernwoerter?sammlung=kern-ck&stufe=2&von=startpunkt",
    );
    expect(levelPracticeHref(ck, 5)).toContain("stufe=5");
    expect(levelPracticeHref({ ...ck, stage: 6 }, 3)).toContain("stufe=6");
    expect(levelPracticeHref(bis20)).toBe(
      "/frei/mathematics?rechnen=plus,minus&bis=20&von=startpunkt",
    );
    expect(levelTitle("math", "bis-20")).toBe("Plus und Minus bis 20");
  });
});

describe("Probeaufgaben", () => {
  it("nimmt zwei verschiedene Zielwörter ohne Kontrast- und gleich klingende Wörter", () => {
    const contrast = new Set<string>();
    for (const file of readdirSync("content/pakete")) {
      if (!file.startsWith("de-kern-")) continue;
      const pkg = JSON.parse(
        readFileSync(`content/pakete/${file}`, "utf8"),
      ) as { entries: { word: string; role: string }[] };
      for (const entry of pkg.entries) {
        if (entry.role === "contrast") contrast.add(entry.word);
      }
    }
    expect(contrast.size).toBeGreaterThan(50);
    for (const { collectionId } of SPELLING_LEVELS.slice(1)) {
      for (let run = 0; run < 40; run += 1) {
        const words = spellingProbe(collectionId);
        expect(new Set(words).size).toBe(2);
        for (const word of words) {
          expect(contrast.has(word), word).toBe(false);
          expect(homophoneHint(word)).toBeUndefined();
        }
      }
    }
  });

  it("stellt je Schritt zwei verschiedene, aussagekräftige Rechenaufgaben", () => {
    for (const level of MATH_LEVELS.slice(1)) {
      for (let run = 0; run < 40; run += 1) {
        const tasks = mathProbe(level.id);
        expect(tasks).toHaveLength(2);
        expect(tasks[0]!.source).not.toBe(tasks[1]!.source);
        if ("mathKinds" in level.practice) {
          for (const task of tasks) {
            expect(level.practice.mathKinds).toContain(task.kind);
          }
        } else {
          for (const task of tasks) {
            expect(level.practice.operations).toContain(task.operation);
            expect(mathFeatureOfTask(task)?.bridge, task.source).not.toBe(
              false,
            );
          }
        }
      }
    }
  });
});
