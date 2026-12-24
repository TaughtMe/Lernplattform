import { describe, expect, it } from "vitest";
import type { LearningEventV1 } from "../learning-bundle";
import { ANIMALS } from "../learner-profile";
import { HOUSES } from "../houses";
import { addonById } from "./addons";
import {
  avatarLabel,
  houseAvatar,
  ownAvatar,
  readHouseAvatar,
  readOwnAvatar,
} from "./avatar";
import { avatarSvg, loanArt } from "./avatar-svg";
import { toggleAddon } from "./creatures";
import { offeredAddons, ownedAddons } from "./finds";
import {
  beginNextRound,
  changeLook,
  chooseSpecies,
  defaultCompanion,
  growthOf,
  ownCompanionSchema,
  withAddon,
  wornDays,
} from "./own-companion";
import {
  EMPTY_HISTORY,
  practiceHistory,
  replayRounds,
  type PracticeHistory,
} from "./practice-history";
import { MAX_ROUND_LEVEL, pointsForLevel, roundName, stageFor } from "./rounds";
import { NO_POINTS, valueLevels } from "./values";

function event(
  id: string,
  occurredAt: string,
  overrides: Partial<LearningEventV1> = {},
): LearningEventV1 {
  return {
    id: `${id}-${occurredAt}`,
    learningObjectId: id,
    occurredAt,
    source: "learning-box",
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

const day = (number: number) =>
  `2026-12-${String(number).padStart(2, "0")}T10:00:00.000Z`;
const total = (history: PracticeHistory) => replayRounds(history, []).points;
/** Ein Verlauf mit so vielen Punkten auf einmal. */
const points = (blick: number, at = day(1)): PracticeHistory => ({
  steps: [{ at, gain: { blick } }],
  days: [],
});

describe("Lernverlauf", () => {
  it("zählt jede geschaffte Aufgabe beim passenden Wert", () => {
    const history = practiceHistory([
      event("haus", day(1)),
      event("house", day(1), { learningArea: "vocabulary" }),
      event("alt", day(1), { learningArea: undefined }),
      event("7x8", day(1), {
        source: "test",
        learningArea: "mathematics",
      }),
      event("f-j", day(1), { source: "typing", learningArea: "typing" }),
      event("text", day(1), { source: "textbox" }),
    ]);
    expect(total(history)).toEqual({
      blick: 1,
      sprache: 4,
      gehirn: 1 + 5,
      tempo: 20,
      // 4 Aufgaben, dazu Lektion und Text mit je fünf: ein Übungstag.
      ausdauer: 10,
    });
    expect(history.days).toEqual(["2026-12-01"]);
  });

  it("zählt Falsches und Aufgedecktes nicht", () => {
    const wrong = {
      knowledge: "incorrect",
      writing: "incorrect",
      selfCorrected: false,
    } as const;
    const spelled = { ...wrong, knowledge: "not-assessed", writing: "correct" };
    expect(
      practiceHistory([
        event("a", day(1), { assessment: wrong }),
        event("b", day(1), { help: "solution" }),
      ]).steps,
    ).toEqual([]);
    expect(
      practiceHistory([
        event("c", day(1), {
          assessment: spelled as LearningEventV1["assessment"],
        }),
      ]).steps,
    ).toHaveLength(1);
  });

  it("zahlt dieselbe Aufgabe erst nach der Wartezeit wieder", () => {
    const counted = (...days: number[]) =>
      practiceHistory(days.map((number) => event("haus", day(number)))).steps
        .length;
    expect(counted(1, 1, 1)).toBe(1);
    expect(counted(1, 2)).toBe(2);
    expect(counted(1, 2, 4)).toBe(2);
    expect(counted(1, 2, 5)).toBe(3);
    // Wiederholtes trainiert zusätzlich das Gehirn.
    expect(
      total(practiceHistory([event("haus", day(2)), event("haus", day(1))])),
    ).toMatchObject({ blick: 2, gehirn: 1 });
  });

  it("zählt eine Tipplektion einmal, einen Text je Durchgang mehr", () => {
    const typing = { source: "typing", learningArea: "typing" } as const;
    const text = { source: "textbox", learningArea: "german" } as const;
    const twice = (extra: Partial<LearningEventV1>) =>
      total(
        practiceHistory([event("x", day(1), extra), event("x", day(3), extra)]),
      );
    expect(twice(typing).tempo).toBe(20);
    expect(twice(text).gehirn).toBe(15);
  });
});

describe("Durchläufe", () => {
  it("steigt von Level 1 bis 25 in wachsenden Schritten", () => {
    const steps = Array.from(
      { length: MAX_ROUND_LEVEL - 1 },
      (_, index) => pointsForLevel(index + 2) - pointsForLevel(index + 1),
    );
    expect(steps.every((step, index) => step >= (steps[index - 1] ?? 1))).toBe(
      true,
    );
    expect(stageFor(1).id).toBe("schluepfling");
    expect(stageFor(25).id).toBe("vollendet");
  });

  it("beginnt den nächsten Durchlauf erst nach Level 25 und nimmt spätere Punkte mit", () => {
    const history: PracticeHistory = {
      steps: [
        { at: day(1), gain: { blick: 2990 } },
        { at: day(2), gain: { blick: 20 } },
        { at: day(3), gain: { gehirn: 30 } },
      ],
      days: [],
    };
    // Zu früh: Der Neustart wirkt nicht.
    expect(replayRounds(history, ["2026-12-01T12:00:00.000Z"]).round).toBe(1);
    const own = beginNextRound(
      { ...defaultCompanion("Fuchs"), path: "blick" },
      day(4),
    );
    expect(own.path).toBeNull();
    const growth = growthOf(own, history);
    expect(growth.round).toBe("meister");
    expect(growth.points).toEqual({ ...NO_POINTS, gehirn: 30 });
    expect(roundName(3)).toBe("Legende");
    expect(roundName(4)).toBe("Legende 2");
  });

  it("hebt überzählige Punkte für den übernächsten Durchlauf auf", () => {
    const history: PracticeHistory = {
      steps: [
        { at: day(1), gain: { blick: 3000 } },
        { at: day(2), gain: { blick: 4000, gehirn: 2000 } },
      ],
      days: [],
    };
    const second = replayRounds(history, [day(3)]);
    expect(second.points).toMatchObject({ blick: 2000, gehirn: 1000 });
    const third = replayRounds(history, [day(3), day(4)]);
    expect(third.round).toBe(3);
    expect(third.points).toMatchObject({ blick: 2000, gehirn: 1000 });
    expect(third.saved).toEqual(NO_POINTS);
  });

  it("lässt Logik mit dem schwächeren Teil wachsen", () => {
    expect(valueLevels({ ...NO_POINTS, blick: 900 }).logik).toBe(1);
    expect(valueLevels({ ...NO_POINTS, blick: 900, gehirn: 20 }).logik).toBe(2);
  });
});

describe("Eigenes Wesen", () => {
  const own = defaultCompanion("Fuchs");

  it("ist ohne Wahl immer dasselbe und besteht die Prüfung", () => {
    expect(defaultCompanion("Fuchs")).toEqual(own);
    expect(ownCompanionSchema.parse(own)).toEqual(own);
    expect(
      new Set(ANIMALS.map(({ name }) => defaultCompanion(name).species)).size,
    ).toBe(3);
  });

  it("schlüpft nach zehn Punkten und bekommt ab Level 10 einen Pfad", () => {
    expect(growthOf(own, EMPTY_HISTORY)).toMatchObject({
      stage: "ei",
      openFinds: 0,
      path: null,
    });
    expect(growthOf(own, points(10)).stage).toBe("schluepfling");
    const grown = growthOf(own, points(pointsForLevel(10)));
    expect(grown).toMatchObject({ stage: "halbstark", path: "blick" });
    expect(
      growthOf({ ...own, path: "tempo" }, points(pointsForLevel(10))).formName,
    ).not.toBe(grown.formName);
    expect(growthOf(own, points(3000)).progress).toBeNull();
  });

  it("behält beim Wechsel des Wesens eine selbst gewählte Farbe", () => {
    const other = own.species === "glut" ? "stein" : "glut";
    expect(chooseSpecies(own, other).look.color).not.toBe(own.look.color);
    const gold = { ...own, look: { ...own.look, color: "pink" as const } };
    expect(chooseSpecies(gold, other).look.color).toBe("pink");
  });

  it("zählt Übungstage nur, solange ein Add-on angelegt ist", () => {
    const [id] = ownedAddons(own);
    const bare = { ...own, look: { ...own.look, addons: {} } };
    const slot = addonById(id!)!.slot;
    const on = changeLook(
      bare,
      withAddon(bare.look, slot, id!),
      "2026-12-01",
      [],
    );
    const days = ["2026-12-01", "2026-12-02", "2026-12-03"];
    expect(wornDays(on, days)[id!]).toBe(2);
    const off = changeLook(on, toggleAddon(on.look, id!), "2026-12-03", days);
    expect(off.look.addons[slot]).toBeUndefined();
    expect(wornDays(off, [...days, "2026-12-04"])[id!]).toBe(2);
    const again = changeLook(off, on.look, "2026-12-04", days);
    expect(wornDays(again, [...days, "2026-12-05"])[id!]).toBe(3);
  });

  it("bietet je Level drei neue Add-ons an, nach dem Neuladen dieselben", () => {
    const growth = growthOf(own, points(pointsForLevel(3)));
    expect(growth.openFinds).toBe(2);
    const offers = offeredAddons(own, growth);
    expect(new Set(offers).size).toBe(3);
    expect(offeredAddons(own, growth)).toEqual(offers);
    for (const id of offers) expect(ownedAddons(own)).not.toContain(id);
    const chosen = { ...own, finds: [offers[0]!, offers[1]!] };
    expect(
      offeredAddons(chosen, growthOf(chosen, points(pointsForLevel(3)))),
    ).toEqual([]);
  });
});

describe("Bilder", () => {
  it("nennt das eigene Wesen beim Namen, nie bei der Kennung", () => {
    const own = { ...defaultCompanion("Fuchs"), name: "Zacki" };
    const avatar = ownAvatar(own, EMPTY_HISTORY);
    expect(avatarLabel(avatar)).toBe("Zacki");
    expect(readOwnAvatar(avatar)?.art.stage).toBe("ei");
    expect(avatarSvg(avatar)).toContain("<svg");
    expect(
      avatarLabel(ownAvatar({ ...own, name: " " }, EMPTY_HISTORY)),
    ).not.toContain("wesen:");
    expect(avatarLabel("Fuchs")).toBe("Fuchs");
    expect(readHouseAvatar("Fuchs")).toBeNull();
  });

  it("zeichnet je Raumname und Haus ein eigenes, immer gleiches Bild", () => {
    const names = [
      ...ANIMALS.map(({ name }) => name),
      ...HOUSES.map(({ id }) => houseAvatar(id)),
    ];
    const pictures = names.map((name) => avatarSvg(name, { still: true }));
    expect(new Set(pictures).size).toBe(names.length);
    expect(avatarSvg("Fuchs", { still: true })).toBe(
      pictures[names.indexOf("Fuchs")],
    );
    expect(avatarSvg(null)).toBe(avatarSvg("unbekannt"));
  });

  it("leiht jedem Tiernamen ein Wesen, das dazu passt", () => {
    expect(loanArt("Fuchs").species).toBe("glut");
    expect(loanArt("Taube").species).toBe("sturm");
    expect(loanArt("Elefant").species).toBe("stein");
    // Vertippte oder fehlende Namen in den Listen verschieben die Verteilung.
    const count = (species: string) =>
      ANIMALS.filter(({ name }) => loanArt(name).species === species).length;
    expect(["glut", "sturm", "stein"].map(count)).toEqual([20, 20, 20]);
  });
});
