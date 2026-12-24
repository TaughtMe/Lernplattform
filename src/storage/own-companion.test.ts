import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultCompanion } from "../domain/companion/own-companion";
import type { LearningEventV1 } from "../domain/learning-bundle";
import {
  OWN_COMPANION_KEY,
  loadPracticeHistory,
  ownCompanionRepository,
  readOwnCompanion,
  subscribePracticeHistory,
} from "./own-companion";
import { PersonalLearningDatabase } from "./personal-learning-events";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const own = { ...defaultCompanion("Fuchs"), name: "Zacki" };

describe("eigenes Tintenwesen speichern", () => {
  it("liest zurück, was gespeichert wurde, und meldet Änderungen", () => {
    const listener = vi.fn();
    const stop = ownCompanionRepository.subscribe(listener);
    expect(ownCompanionRepository.snapshot()).toBeNull();
    ownCompanionRepository.save(own);
    expect(listener).toHaveBeenCalledOnce();
    expect(readOwnCompanion(ownCompanionRepository.snapshot())).toEqual(own);
    stop();
    ownCompanionRepository.save(own);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("weist Unlesbares ab, ohne es zu überschreiben", () => {
    localStorage.setItem(OWN_COMPANION_KEY, "{kaputt");
    expect(readOwnCompanion(ownCompanionRepository.snapshot())).toBeNull();
    expect(readOwnCompanion(JSON.stringify({ version: 2 }))).toBeNull();
    expect(localStorage.getItem(OWN_COMPANION_KEY)).toBe("{kaputt");
    expect(() =>
      ownCompanionRepository.save({ ...own, name: "x".repeat(99) }),
    ).toThrow();
  });

  it("behält Add-ons, die es nur in einer neueren Fassung gibt", () => {
    const newer = {
      ...own,
      look: { ...own.look, addons: { kopf: "kopf-von-morgen" } },
      finds: ["kopf-von-morgen"],
    };
    expect(readOwnCompanion(JSON.stringify(newer))).toEqual(newer);
  });

  it("kommt mit gesperrtem Speicher zurecht", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("gesperrt");
    });
    expect(ownCompanionRepository.snapshot()).toBeNull();
    expect(() => ownCompanionRepository.save(own)).toThrow("gesperrt");
  });

  it("meldet neue Lernereignisse, solange jemand zuhört", async () => {
    const listener = vi.fn();
    const stop = subscribePracticeHistory(listener);
    const database = new PersonalLearningDatabase();
    const add = (id: string) =>
      database.learningEvents.add({ id } as LearningEventV1);
    await add("a");
    await vi.waitFor(() => expect(listener).toHaveBeenCalled());
    stop();
    const calls = listener.mock.calls.length;
    await add("b");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(listener).toHaveBeenCalledTimes(calls);
    await database.delete();
  });

  it("leitet den Stand aus vorhandenen Lernereignissen ab und lässt sie unverändert", async () => {
    const name = `test-${crypto.randomUUID()}`;
    const database = new PersonalLearningDatabase(name);
    const event: LearningEventV1 = {
      id: "e1",
      learningObjectId: "haus",
      occurredAt: "2026-12-01T10:00:00.000Z",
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
    };
    await database.learningEvents.bulkAdd([
      event,
      { id: "kaputt" } as LearningEventV1,
    ]);
    const history = await loadPracticeHistory(database);
    expect(history.steps).toEqual([
      { at: event.occurredAt, gain: { blick: 1 } },
    ]);
    const again = new PersonalLearningDatabase(name);
    expect(await again.learningEvents.count()).toBe(2);
    await again.delete();
  });
});
