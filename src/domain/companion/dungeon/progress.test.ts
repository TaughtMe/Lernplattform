import { describe, expect, it } from "vitest";
import type { LearningEventV1 } from "../../learning-bundle";
import type { LearningWordProgress } from "../../learning-word-progress";
import { valueLevels, NO_POINTS } from "../values";
import { buildDeck, cardStanding, cardText } from "./cards";
import {
  DUNGEON_ROUND_PREFIX,
  MAX_COINS,
  coinBalance,
  coinSteps,
} from "./coins";
import {
  NEW_DUNGEON,
  dungeonProgressSchema,
  enterDungeon,
  playDungeon,
  withSpecies,
  type DungeonProgress,
} from "./progress";
import { SKILL_IDS, activeSkills } from "./skills";
import { TEST_WORDS } from "./test-player";
import { cardProgress, starterWords, wordStandings } from "./words";

const at = (day: number) =>
  `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`;

function event(
  id: string,
  occurredAt: string,
  overrides: Partial<LearningEventV1> = {},
): LearningEventV1 {
  return {
    id: `${id}-${occurredAt}`,
    learningObjectId: id,
    occurredAt,
    source: "learning-word",
    learningArea: "german",
    roundId: "runde",
    direction: "prompt-to-answer",
    answerMode: "typed",
    help: "none",
    assessment: {
      knowledge: "correct",
      writing: "correct",
      selfCorrected: false,
    },
    ...overrides,
  };
}

const words = (count: number, day: number, extra = {}) =>
  Array.from({ length: count }, (_, index) =>
    event(`wort-${index}`, at(day), extra),
  );

describe("Münzen", () => {
  it("zahlt zehn geschaffte Wörter mit einer Münze, vor der Wartezeit nichts", () => {
    const first = words(10, 1);
    expect(coinBalance(coinSteps(first), [])).toEqual({ coins: 1, parts: 0 });
    const again = [...first, ...words(10, 1, { id: "nochmal" })];
    expect(coinBalance(coinSteps(again), []).coins).toBe(1);
    expect(coinBalance(coinSteps([...first, ...words(10, 2)]), []).coins).toBe(
      2,
    );
  });

  it("zählt weder Fehler noch andere Fächer noch den Dungeon selbst", () => {
    const wrong = {
      assessment: {
        knowledge: "incorrect",
        writing: "incorrect",
        selfCorrected: false,
      },
    };
    expect(
      coinSteps([
        ...words(3, 1, wrong),
        ...words(3, 1, { learningArea: "mathematics" }),
        ...words(3, 1, { roundId: `${DUNGEON_ROUND_PREFIX}1` }),
      ]),
    ).toEqual([]);
  });

  it("gibt für schwerere Textdurchgänge mehr", () => {
    const texts = [1, 2, 5, 12].map((day) =>
      event("text", at(day), { source: "textbox" }),
    );
    expect(coinSteps(texts).map(({ parts }) => parts)).toEqual([2, 4, 7, 10]);
  });

  it("hält den Vorrat klein und nimmt nie mehr, als da ist", () => {
    const steps = [{ at: at(1), parts: 500 }];
    expect(coinBalance(steps, []).coins).toBe(MAX_COINS);
    expect(coinBalance(steps, [at(2)]).coins).toBe(MAX_COINS - 1);
    expect(coinBalance([{ at: at(3), parts: 10 }], [at(2)]).coins).toBe(1);
  });
});

describe("Wörter und Karten", () => {
  it("nimmt nur geprüfte Kernwörter, jedes einmal und mit Satz", () => {
    expect(TEST_WORDS.length).toBeGreaterThan(250);
    expect(new Set(TEST_WORDS.map(({ id }) => id)).size).toBe(
      TEST_WORDS.length,
    );
    for (const { word, sentence, spot } of TEST_WORDS) {
      expect(sentence).toContain(word);
      expect(word.slice(spot.index)).toMatch(new RegExp(`^${spot.letters}`));
    }
  });

  it("gibt Neulingen Wörter, bei denen Raten nicht hilft", () => {
    const starters = starterWords(TEST_WORDS);
    const words = TEST_WORDS.filter(({ id }) => starters.includes(id));
    // Genug für einen Lauf ohne Wiederholung, und jeder Trick kommt vor.
    expect(words.length).toBeGreaterThan(40);
    expect(new Set(words.map(({ strategy }) => strategy)).size).toBe(4);
    // Wer immer die längere Schreibung nimmt, liegt oft genug falsch.
    const longer = words.filter(
      ({ spot }) => spot.letters.length > spot.confusion.length,
    );
    expect(longer.length / words.length).toBeLessThan(0.5);
  });

  it("liest Fälliges, Fehler und Sicheres aus dem Lernstand", () => {
    const progress = (id: string, box: LearningWordProgress["box"]) => ({
      id,
      word: id,
      stage: 4 as const,
      box,
      dueAt: at(10),
      attempts: 1,
      incorrectAttempts: 0,
      helpUses: 0,
      lastPracticedAt: at(9),
    });
    const [safe, wrong] = TEST_WORDS as [
      (typeof TEST_WORDS)[0],
      (typeof TEST_WORDS)[0],
    ];
    const standings = wordStandings(
      [progress(safe.id, 3), progress(wrong.id, 1)],
      [
        event(safe.id, at(1)),
        event(safe.id, at(5), { roundId: "zweite" }),
        event(wrong.id, at(9), {
          assessment: {
            knowledge: "incorrect",
            writing: "incorrect",
            selfCorrected: false,
          },
        }),
      ],
      at(9),
    );
    expect(standings).toEqual([
      {
        wordId: safe.id,
        due: false,
        mistake: false,
        counted: 2,
        resting: false,
      },
      {
        wordId: wrong.id,
        due: false,
        mistake: true,
        counted: 0,
        resting: false,
      },
    ]);
    // Jedes Wort zählt für die Karte seiner Regel, vor der Wartezeit nicht.
    const cards = Object.values(cardProgress(TEST_WORDS, standings));
    expect(cards).toHaveLength(10);
    expect(cards.filter(({ next }) => next!.have === 2)).toHaveLength(1);
    const today = wordStandings(
      [progress(safe.id, 1)],
      [event(safe.id, at(9))],
      at(9),
    );
    expect(today[0]).toMatchObject({ counted: 1, resting: true });
  });

  it("hebt Karten mit geschafften Wörtern auf fünf Level", () => {
    expect(cardStanding(0)).toEqual({ level: 1, next: { have: 0, need: 5 } });
    expect(cardStanding(14)).toEqual({ level: 2, next: { have: 9, need: 10 } });
    expect(cardStanding(500)).toEqual({ level: 5, next: null });
    expect(cardText("haken", 1)).toBe("6 Schaden");
    expect(cardText("haken", 3)).toBe("8 Schaden");
    expect(cardText("trick", 5)).toBe("2 Karten ziehen, 2 Tinte dazu");
    expect(buildDeck({})).not.toContain("trick");
    expect(buildDeck({ trick: 3 })).toContain("trick");
  });

  it("schaltet mit den Werten Funktionen frei", () => {
    expect(activeSkills(valueLevels(NO_POINTS))).toEqual([]);
    expect(activeSkills(valueLevels({ ...NO_POINTS, blick: 20 }))).toEqual([
      "schwachstelle",
    ]);
    const all = Object.fromEntries(
      Object.keys(NO_POINTS).map((id) => [id, 800]),
    ) as typeof NO_POINTS;
    expect(activeSkills(valueLevels(all))).toHaveLength(SKILL_IDS.length);
  });
});

describe("Spielstand", () => {
  const input = {
    id: "lauf",
    code: "AB23",
    coins: 0,
    species: "glut",
    levels: valueLevels(NO_POINTS),
    cards: {},
    now: at(3),
    seed: 5,
  } as const;
  const context = {
    words: new Map(TEST_WORDS.map((word) => [word.id, word])),
    standings: [],
    starters: starterWords(TEST_WORDS),
    levels: {},
    today: "2026-12-03",
    owned: [],
    round: "basis",
  } as const;
  const playing = (changes: object): DungeonProgress => {
    const progress = enterDungeon(NEW_DUNGEON, input)!;
    return { ...progress, run: { ...progress.run!, ...changes } };
  };

  it("lässt den ersten Lauf frei und verlangt danach eine Münze", () => {
    const first = enterDungeon(NEW_DUNGEON, input)!;
    expect(first).toMatchObject({ freeRunUsed: true, spent: [] });
    expect(enterDungeon(first, input)).toBeNull();
    expect(enterDungeon(first, { ...input, coins: 1 })?.spent).toEqual([at(3)]);
  });

  it("wechselt mit dem Wesen auch seinen Vorteil", () => {
    const progress = playing({ battle: { species: "glut", round: 2 } });
    expect(withSpecies(progress, "glut")).toBe(progress);
    expect(withSpecies(progress, "stein").run).toMatchObject({
      species: "stein",
      battle: { species: "stein", round: 2 },
    });
    expect(withSpecies(NEW_DUNGEON, "stein")).toBe(NEW_DUNGEON);
  });

  it("übersteht das Speichern und lässt nur unpassende Läufe weg", () => {
    const progress = enterDungeon(NEW_DUNGEON, input)!;
    const text = JSON.stringify(progress);
    expect(dungeonProgressSchema.parse(JSON.parse(text))).toEqual(progress);
    const old = { ...progress, treasures: ["kopf-krone"], run: { version: 0 } };
    expect(dungeonProgressSchema.parse(old)).toMatchObject({
      run: null,
      treasures: ["kopf-krone"],
    });
  });

  it("meldet die Antwort, zählt dasselbe Wort nur einmal als ersten Versuch", () => {
    const doors = enterDungeon(NEW_DUNGEON, input)!.run!.map.stations[0]!;
    const door = (form: string) =>
      playDungeon(
        enterDungeon(NEW_DUNGEON, input)!,
        {
          type: "chooseDoor",
          index: doors.findIndex(
            (entry) => "form" in entry && entry.form === form,
          ),
        },
        context,
      ).progress;
    let progress = door("gap");
    const { task } = progress.run!;
    const answer = { type: "answer", answer: "falsch" } as const;
    const { step, progress: after } = playDungeon(progress, answer, context);
    expect(step?.answer).toMatchObject({ correct: false, first: true });
    expect(after.run!.tally.missed).toEqual([task!.word]);
    expect(playDungeon(after, answer, context).progress).toBe(after);
    progress = { ...after, run: { ...after.run!, task, result: null } };
    expect(playDungeon(progress, answer, context).step?.answer?.first).toBe(
      false,
    );
    // Der Trick allein sagt nichts über das Schreiben.
    const trick = playDungeon(door("strategy"), answer, context);
    expect(trick.step?.run.tally).toEqual({ tasks: 1, correct: 0, missed: [] });
    expect(trick.step?.answer).toBeUndefined();
  });

  it("öffnet je Tag eine Truhe und behält den Fund", () => {
    const { step, progress } = playDungeon(
      playing({ phase: "chest", chest: ["kopf-krone", "kopf-kapuze"] }),
      { type: "takeFind", find: "kopf-krone" },
      context,
    );
    expect(step?.run.phase).toBe("done");
    expect(progress).toMatchObject({
      treasures: ["kopf-krone"],
      lastChestDay: "2026-12-03",
      guardians: { [progress.run!.map.guardian]: 1 },
    });
  });
});
