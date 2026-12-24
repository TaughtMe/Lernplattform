import { describe, expect, it } from "vitest";
import { SPECIES_IDS } from "../creatures";
import { createRng } from "../random";
import { createBattle, endTurn, playCard, type Battle } from "./battle";
import { cardSvg } from "./card-art";
import { CARD_IDS, STARTER_DECK } from "./cards";
import { afterFight, paceFactor } from "./difficulty";
import {
  createDungeonCode,
  generateDungeon,
  normalizeDungeonCode,
  visibleDoors,
} from "./map";
import { monsterSvg } from "./monster-art";
import { GUARDIANS, MAX_ENEMIES, MONSTERS, type MonsterId } from "./monsters";
import { advanceRun, startRun, type Run } from "./run";
import {
  STRATEGIES,
  buildTask,
  chooseWord,
  type PracticeWord,
  type WordStanding,
} from "./tasks";
import { TEST_WORDS, playRun } from "./test-player";
import { BASE_INK } from "./traits";
import { starterWords } from "./words";

const WORDS = new Map(TEST_WORDS.map((word) => [word.id, word]));

function battle(input: Partial<Parameters<typeof createBattle>[0]> = {}) {
  return createBattle({
    species: "glut",
    hp: 20,
    maxHp: 20,
    monsters: ["geodreieck"],
    deck: STARTER_DECK,
    rng: createRng(1),
    ...input,
  });
}
const withHand = (current: Battle, hand: Battle["hand"], ink = 6): Battle => ({
  ...current,
  hand,
  ink,
});

describe("Kampf", () => {
  it("füllt die Tinte jede Runde neu und hebt nur mit Funktion etwas auf", () => {
    expect(battle().ink).toBe(BASE_INK);
    expect(battle({ bonus: { ink: 2 } }).ink).toBe(BASE_INK + 2);
    expect(endTurn(battle()).battle.ink).toBe(BASE_INK);
    expect(endTurn(battle({ skills: ["vorrat"] })).battle.ink).toBe(
      BASE_INK + 2,
    );
  });

  it("wirkt nach einem Fehler nur halb und ohne Zusatz des Wesens", () => {
    const start = withHand(battle({ species: "stein" }), ["haken", "dehn"]);
    const hp = start.enemies[0]!.hp;
    const weak = playCard(start, "haken", 0, { weak: true }).battle;
    expect(weak.enemies[0]!.hp).toBe(hp - 3);
    expect(weak.hero.shield).toBe(0);
    expect(playCard(weak, "dehn", 0, { weak: true }).battle.hero.shield).toBe(
      3,
    );
  });

  it("zündet bei Glut an: die nächsten zwei Angriffe treffen stärker", () => {
    let current = withHand(battle({ monsters: ["radierfuessler"] }), [
      "blitz",
      "haken",
      "echo",
    ]);
    const hp = () => current.enemies[0]!.hp;
    current = playCard(current, "blitz").battle;
    expect(hp()).toBe(38);
    current = playCard(current, "haken").battle;
    expect(hp()).toBe(29);
  });

  it("gibt Sturm Schwung und Stein Schild", () => {
    const storm = playCard(
      withHand(battle({ species: "sturm" }), ["blitz", "haken"]),
      "blitz",
    ).battle;
    expect(playCard(storm, "haken").battle.ink).toBe(3);
    const stone = playCard(
      withHand(battle({ species: "stein" }), ["blitz"]),
      "blitz",
    ).battle;
    expect(stone.hero.shield).toBe(2);
  });

  it("bricht das Geodreieck bei halbem Leben in zwei Stücke", () => {
    let current = battle();
    for (let index = 0; index < 5; index += 1) {
      current = playCard(withHand(current, ["spurt"]), "spurt").battle;
      if (current.enemies.length > 1) break;
    }
    expect(current.enemies.map((enemy) => enemy.kind)).toEqual([
      "bruchstueck",
      "bruchstueck",
    ]);
    expect(current.enemies.length).toBeLessThanOrEqual(MAX_ENEMIES);
    expect(endTurn(current).battle.hero.hp).toBe(20);
  });

  it("tauscht mit Verwandlung die Hand, nach einem Fehler nur die halbe", () => {
    const hand = ["klecks", "wandel", "blitz", "haken", "echo"] as const;
    const start = { ...withHand(battle(), [...hand]), pile: [] };
    const kept = (weak: boolean) =>
      playCard(start, "wandel", 0, { weak }).battle.hand.filter(
        (id) => id === "haken" || id === "echo",
      );
    expect(playCard(start, "wandel").battle.hand).toHaveLength(4);
    expect(kept(true)).toEqual(["haken", "echo"]);
    expect(playCard(start, "wandel", 0, { weak: true }).events).toContainEqual({
      type: "draw",
      count: 1,
    });
  });

  it("lässt unbezahlbare Karten wirkungslos", () => {
    const current = withHand(battle(), ["spurt"], 2);
    expect(playCard(current, "spurt").battle).toBe(current);
  });

  it("macht die nächste Karte nach dem Netz teurer, den Klecks nicht", () => {
    let current = battle({ monsters: ["zirkelspinne"] });
    current = endTurn(endTurn(current).battle).battle;
    expect(current.web).toBe(1);
    const after = playCard(withHand(current, ["klecks", "echo"]), "echo");
    expect(after.battle.ink).toBe(4);
  });
});

describe("Dungeon", () => {
  it("ergibt aus demselben Code denselben Dungeon", () => {
    expect(generateDungeon("AB23")).toEqual(generateDungeon("AB23"));
    const guardians = new Set(
      Array.from(
        { length: 40 },
        (_, seed) =>
          generateDungeon(createDungeonCode(createRng(seed))).guardian,
      ),
    );
    expect(guardians.size).toBe(GUARDIANS.length);
  });

  it("prüft Codes und versteckt den Geheimraum", () => {
    expect(normalizeDungeonCode(" ab23 ")).toBe("AB23");
    expect(normalizeDungeonCode("AB0I")).toBeNull();
    const map = generateDungeon("AB23");
    expect(visibleDoors(map, 2, false)).toHaveLength(2);
    expect(visibleDoors(map, 2, true)).toHaveLength(3);
  });

  it("kommt immer zu einem Ende", () => {
    for (const species of SPECIES_IDS) {
      for (const difficulty of [1, 5] as const) {
        for (let seed = 0; seed < 4; seed += 1) {
          const result = playRun({ species, accuracy: 0.6, difficulty, seed });
          expect(result.tasks).toBeGreaterThan(5);
        }
      }
    }
  }, 30_000);

  it("ist auf der leichtesten Stufe mit halbem Wissen zu schaffen", () => {
    const results = SPECIES_IDS.flatMap((species) =>
      Array.from({ length: 8 }, (_, seed) =>
        playRun({ species, accuracy: 0.5, difficulty: 1, seed }),
      ),
    );
    const won = results.filter((result) => result.won).length;
    expect(won / results.length).toBeGreaterThanOrEqual(0.85);
  }, 30_000);
});

describe("Karte und Aufgabe", () => {
  const context = {
    words: WORDS,
    standings: TEST_WORDS.map(({ id, packageId }) => ({
      wordId: id,
      due: false,
      mistake: packageId === "de-kern-tz",
      counted: 0,
      resting: false,
    })),
    starters: [],
    levels: {},
    chest: () => [],
  };
  const inFight = (): Run => {
    const run = startRun({
      id: "lauf",
      code: "AB23",
      difficulty: 2,
      species: "sturm",
      skills: [],
      deck: STARTER_DECK,
      hasGoldCard: false,
      seed: 1,
    });
    return {
      ...run,
      phase: "fight-cards",
      battle: withHand(battle({ species: "sturm" }), ["blitz", "dehn"], 4),
    };
  };
  const act = (run: Run, action: Parameters<typeof advanceRun>[1]) =>
    advanceRun(run, action, context);

  it("fragt ein Wort aus dem Paket der Karte, bevor sie wirkt", () => {
    const opened = act(inFight(), { type: "chooseCard", card: "blitz" }).run;
    expect(opened.phase).toBe("fight-challenge");
    expect(opened.battle!.ink).toBe(4);
    expect(opened.task).toMatchObject({ form: "write", mistake: true });
    expect(WORDS.get(opened.task!.wordId)!.packageId).toBe("de-kern-tz");
    const step = act(opened, { type: "answer", answer: opened.task!.solution });
    expect(step.answer?.correct).toBe(true);
    expect(step.run.phase).toBe("fight-cards");
    // 2 bezahlt, 1 zurück für das alte Fehlerwort.
    expect(step.run.battle!.ink).toBe(3);
    expect(step.events[0]).toMatchObject({ type: "played", weak: false });
  });

  it("zeigt nach einem Fehler erst die Rückmeldung, dann wirkt sie halb", () => {
    const opened = act(inFight(), { type: "chooseCard", card: "blitz" }).run;
    const wrong = act(opened, { type: "answer", answer: "falsch" });
    expect(wrong.run.phase).toBe("fight-challenge");
    expect(wrong.run.result?.correct).toBe(false);
    const step = act(wrong.run, { type: "nextTask" });
    expect(step.events[0]).toMatchObject({ weak: true, inkBack: 0 });
    expect(step.run.battle!.hand).toEqual(["dehn"]);
  });

  it("wechselt den gesuchten Trick, auch wenn erst ein Paket geübt ist", () => {
    const practised = new Set(
      TEST_WORDS.filter(({ packageId }) => packageId === "de-kern-auslaut").map(
        ({ id }) => id,
      ),
    );
    const tricks = Array.from(
      { length: 12 },
      (_, seed) =>
        chooseWord({
          words: WORDS,
          standings: context.standings.filter(({ wordId }) =>
            practised.has(wordId),
          ),
          starters: starterWords(TEST_WORDS),
          form: "strategy",
          recent: [],
          rng: createRng(seed),
        }).word.strategy,
    );
    expect(new Set(tricks).size).toBeGreaterThan(1);
  });

  it("wirkt mit dem Level der Karte stärker", () => {
    const start = withHand(battle({ species: "stein" }), ["haken"]);
    const hp = start.enemies[0]!.hp;
    const { enemies } = playCard(start, "haken", 0, { level: 3 }).battle;
    expect(enemies[0]!.hp).toBe(hp - 8);
  });

  it("schwächt die Gegner nach jeder Niederlage, bis der Kampf gewonnen ist", () => {
    const door = { type: "fight", monsters: ["bruchstueck"] } as const;
    const lost: Run = { ...inFight(), phase: "fight-lost", door };
    const again = act(lost, { type: "retryFight" }).run;
    expect(again).toMatchObject({ retries: 1, hp: again.maxHp });
    const third = act(
      { ...again, phase: "fight-lost" },
      { type: "retryFight" },
    );
    const life = (run: Run) => run.battle!.enemies[0]!.maxHp;
    expect(life(third.run)).toBeLessThan(life(again));
    const enemy = { ...third.run.battle!.enemies[0]!, hp: 1 };
    const opened = act(
      {
        ...third.run,
        battle: {
          ...withHand(third.run.battle!, ["klecks"]),
          enemies: [enemy],
        },
      },
      { type: "chooseCard", card: "klecks" },
    ).run;
    const won = act(opened, { type: "answer", answer: opened.task!.solution });
    expect(won).toMatchObject({ fight: "won", run: { retries: 0 } });
  });

  it("behält die Aufgabe, wenn der Schüler zurück zur Hand geht", () => {
    const opened = act(inFight(), { type: "chooseCard", card: "blitz" }).run;
    const back = act(opened, { type: "backToHand" }).run;
    expect(back.phase).toBe("fight-cards");
    expect(back.battle!.ink).toBe(4);
    expect(act(back, { type: "chooseCard", card: "blitz" }).run.task).toEqual(
      opened.task,
    );
  });
});

describe("Zeichnungen", () => {
  it("sind gültige Bilder", () => {
    const drawings = [
      ...CARD_IDS.map((id) => cardSvg(id)),
      ...Object.keys(MONSTERS).map((id) => monsterSvg(id as MonsterId, 0.4)),
    ];
    for (const svg of drawings) {
      const parsed = new DOMParser().parseFromString(svg, "image/svg+xml");
      expect(parsed.querySelector("parsererror")).toBeNull();
    }
  });
});

describe("Aufgaben", () => {
  const words = new Map([...WORDS].slice(0, 12));
  const ids = [...words.keys()];

  it("fragt zuerst, was schon geübt wurde, Fälliges vorneweg", () => {
    const standings = ids.slice(0, 6).map((wordId, index) => ({
      wordId,
      due: index === 3,
      mistake: index === 2,
      counted: 0,
      resting: false,
    }));
    const choose = (extra: object) =>
      chooseWord({
        words,
        standings,
        starters: ids.slice(6),
        form: "write",
        recent: [],
        rng: createRng(3),
        ...extra,
      });
    expect(choose({}).word.id).toBe(ids[3]);
    expect(choose({ mistakesFirst: true })).toMatchObject({
      word: { id: ids[2] },
      mistake: true,
    });
    for (let seed = 0; seed < 30; seed += 1) {
      const { word } = choose({
        rng: createRng(seed),
        recent: [ids[2], ids[3]],
      });
      expect(ids.slice(0, 6)).toContain(word.id);
    }
  });

  it("fragt nur geübte Pakete ab, sobald es eins gibt", () => {
    const auslaut = TEST_WORDS.filter(
      ({ packageId }) => packageId === "de-kern-auslaut",
    );
    const packages = (practised: number) => {
      const standings = auslaut.slice(0, practised).map(({ id }) => ({
        wordId: id,
        due: false,
        mistake: false,
        counted: 0,
        resting: false,
      }));
      const chosen = Array.from({ length: 40 }, (_, seed) =>
        chooseWord({
          words: WORDS,
          standings,
          starters: starterWords(TEST_WORDS),
          form: "gap",
          recent: [],
          solved: new Set(standings.map(({ wordId }) => wordId)),
          // Karte aus einem Paket, das noch nicht dran war.
          packageId: "de-kern-dehnungs-h",
          rng: createRng(seed),
        }),
      );
      return new Set(chosen.map(({ word }) => word.packageId));
    };
    expect(packages(5)).toEqual(new Set(["de-kern-auslaut"]));
    expect(packages(4).size).toBe(4);
    expect(packages(0)).not.toContain("de-kern-dehnungs-h");
  });

  it("übergeht Lernstand zu Wörtern, die es im Dungeon nicht gibt", () => {
    const standings = Array.from({ length: 9 }, (_, index) => ({
      wordId: `fremd-${index}`,
      due: true,
      mistake: true,
      counted: 0,
      resting: false,
    }));
    for (let seed = 0; seed < 20; seed += 1) {
      const { word, mistake } = chooseWord({
        words,
        standings,
        starters: ids.slice(0, 6),
        form: "write",
        recent: [],
        rng: createRng(seed),
      });
      expect(ids.slice(0, 6)).toContain(word.id);
      expect(mistake).toBe(false);
    }
  });

  it("bringt im allerersten Lauf immer neue Wörter", () => {
    const standings: WordStanding[] = [];
    const solved = new Set<string>();
    for (let count = 0; count < 20; count += 1) {
      const { word } = chooseWord({
        words: WORDS,
        standings,
        starters: starterWords(TEST_WORDS),
        form: "write",
        recent: [],
        solved,
        rng: createRng(count),
      });
      solved.add(word.id);
      standings.push({
        wordId: word.id,
        due: false,
        mistake: false,
        counted: 0,
        resting: false,
      });
    }
    expect(solved.size).toBe(20);
  });

  it("stellt Gelöstes hinten an, auch wenn es fällig bleibt", () => {
    const [due, solvedCard, other] = ids as [string, string, string];
    const standings = ids.map((wordId) => ({
      wordId,
      due: wordId === due,
      mistake: false,
      counted: 0,
      resting: false,
    }));
    const choose = (solved: string[]) =>
      chooseWord({
        words: new Map(ids.map((id) => [id, words.get(id)!])),
        standings,
        starters: [],
        form: "write",
        recent: [],
        solved: new Set(solved),
        rng: createRng(1),
      }).word.id;
    expect(choose([])).toBe(due);
    expect(choose(ids.filter((id) => id !== other))).toBe(other);
    expect([due, solvedCard]).not.toContain(choose([due, solvedCard]));
  });

  it("verrät den richtigen Trick nicht durch die Auswahl", () => {
    const rng = createRng(1);
    const wrong = new Set<string>();
    for (const word of WORDS.values()) {
      const task = buildTask({ word, mistake: false, form: "strategy", rng });
      if (task.form !== "strategy") continue;
      expect(new Set(task.options).size).toBe(3);
      expect(task.options).toContain(task.solution);
      // Bei „Bett“ hilft beides, darum steht nie beides zur Wahl.
      expect(task.options).not.toEqual(
        expect.arrayContaining([STRATEGIES.silbieren, STRATEGIES.verlaengern]),
      );
      for (const option of task.options) {
        if (option !== task.solution) wrong.add(option);
      }
    }
    expect([...wrong].sort()).toEqual(Object.values(STRATEGIES).sort());
  });

  it("schreibt, wenn das Wort keine Verwechslung hat", () => {
    const word: PracticeWord = {
      id: "x",
      word: "Vater",
      packageId: "p",
      spot: { index: 0, letters: "V", confusion: "" },
      hint: "Merken",
      sentence: "Mein Vater kocht.",
    };
    const task = buildTask({
      word,
      mistake: false,
      form: "gap",
      rng: createRng(1),
    });
    expect(task.form).toBe("write");
  });
});

describe("Schwierigkeit", () => {
  it("steigt nach drei Siegen und fällt nach zwei Niederlagen", () => {
    let state = { level: 1 as const, wins: 0, losses: 0 } as Parameters<
      typeof afterFight
    >[0];
    for (let index = 0; index < 3; index += 1) state = afterFight(state, "won");
    expect(state.level).toBe(2);
    for (let index = 0; index < 2; index += 1)
      state = afterFight(state, "lost");
    expect(state.level).toBe(1);
  });

  it("verkürzt Läufe nur bei langsamem Tippen", () => {
    expect(paceFactor(Array(10).fill(20))).toBe(0.75);
    expect(paceFactor(Array(10).fill(3))).toBe(1);
    expect(paceFactor([30, 30])).toBe(1);
  });
});
