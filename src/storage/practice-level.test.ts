import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { getLearningWordCollection } from "../domain/german-learning-content";
import {
  exportPersonalLearningBackup,
  restorePersonalLearningBackup,
} from "./personal-backup";
import {
  createLearningWordProgressRepository,
  PersonalLearningDatabase,
} from "./personal-learning-events";
import { createPracticeLevelRepository } from "./practice-level";

const databases: PersonalLearningDatabase[] = [];

function createDatabase() {
  const database = new PersonalLearningDatabase(
    `startpunkt-stand-${crypto.randomUUID()}`,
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

const START = "2026-12-23T08:00:00.000Z";
const LATER = "2026-12-23T09:00:00.000Z";
const CK = { id: "spelling", levelId: "kern-ck", stage: 2 } as const;

describe("Gemerkter Startpunkt", () => {
  it("fehlt ohne Startpunkt und bleibt danach je Bereich gespeichert", async () => {
    const database = createDatabase();
    const levels = createPracticeLevelRepository(database);
    expect(await levels.load("spelling")).toBeUndefined();
    await levels.saveStartPoint(CK, START);
    expect(await levels.load("spelling")).toMatchObject({
      level: { ...CK, since: START },
      progress: { counted: 0, clean: 0, ready: false },
    });
    expect(await levels.load("math")).toBeUndefined();
  });

  it("wird durch zehn frei geschriebene Wörter bereit und steigt nach der Probe genau einmal", async () => {
    const database = createDatabase();
    const levels = createPracticeLevelRepository(database);
    const words = createLearningWordProgressRepository(database);
    await levels.saveStartPoint(CK, START);
    const list = getLearningWordCollection("kern-ck")!.words.slice(0, 10);
    for (const [index, word] of list.entries()) {
      await words.recordAttempt({
        words: [word],
        correct: index !== 3,
        usedHelp: false,
        selfCorrected: false,
        stage: 4,
        roundId: "runde",
        attemptId: `a${index}`,
        now: new Date(Date.parse(START) + (index + 1) * 1000).toISOString(),
      });
    }
    expect((await levels.load("spelling"))?.progress).toEqual({
      counted: 10,
      clean: 9,
      ready: true,
    });

    const probe = {
      from: { ...CK, since: START },
      passed: true,
    };
    await levels.saveProbe(probe, LATER);
    // Zweiter Tab meldet dasselbe Ergebnis noch einmal.
    await levels.saveProbe(probe, LATER);
    expect(await levels.load("spelling")).toMatchObject({
      level: { levelId: "kern-tz", stage: 4, since: LATER },
      progress: { counted: 0, ready: false },
    });
  });

  it("nimmt nach einer misslungenen Probe kein Ergebnis eines zweiten Tabs mehr an", async () => {
    const levels = createPracticeLevelRepository(createDatabase());
    const from = await levels.saveStartPoint(CK, START);
    await levels.saveProbe({ from, passed: false }, LATER);
    await levels.saveProbe({ from, passed: true }, LATER);
    expect((await levels.load("spelling"))?.level).toEqual({
      ...CK,
      since: LATER,
    });
  });

  it("ignoriert einen unbekannten Schritt, bis ein neuer Startpunkt ihn ersetzt", async () => {
    const database = createDatabase();
    const levels = createPracticeLevelRepository(database);
    await database.practiceLevels.put({ ...CK, levelId: "neu", since: START });
    expect(await levels.load("spelling")).toBeUndefined();
    await levels.saveStartPoint(CK, LATER);
    expect((await levels.load("spelling"))?.level.levelId).toBe("kern-ck");
  });

  it("steht in der Sicherung; das Einspielen stuft nie zurück", async () => {
    const source = createDatabase();
    await createPracticeLevelRepository(source).saveStartPoint(CK, LATER);
    const backup = await exportPersonalLearningBackup(source, LATER);
    expect(backup.data.practiceLevels).toHaveLength(1);

    const empty = createDatabase();
    expect((await restorePersonalLearningBackup(backup, empty)).added).toBe(1);
    expect(
      (await createPracticeLevelRepository(empty).load("spelling"))?.level
        .levelId,
    ).toBe("kern-ck");

    const further = createDatabase();
    const levels = createPracticeLevelRepository(further);
    await levels.saveStartPoint({ ...CK, levelId: "kern-umlaut" }, START);
    const result = await restorePersonalLearningBackup(backup, further);
    expect(result).toMatchObject({ unchanged: 1, updated: 0, conflicts: [] });
    expect((await levels.load("spelling"))?.level.levelId).toBe("kern-umlaut");

    const behind = createDatabase();
    const behindLevels = createPracticeLevelRepository(behind);
    await behindLevels.saveStartPoint({ ...CK, levelId: "basics" }, START);
    expect((await restorePersonalLearningBackup(backup, behind)).updated).toBe(
      1,
    );
    expect((await behindLevels.load("spelling"))?.level.levelId).toBe(
      "kern-ck",
    );
  });

  it("liest ältere Sicherungen ohne gemerkten Startpunkt", async () => {
    const backup = JSON.parse(
      JSON.stringify(await exportPersonalLearningBackup(createDatabase())),
    ) as { data: Record<string, unknown> };
    delete backup.data["practiceLevels"];
    const target = createDatabase();
    await restorePersonalLearningBackup(backup, target);
    expect(await target.practiceLevels.count()).toBe(0);
  });
});
