import { describe, expect, it } from "vitest";
import { deliveredCorePackages } from "./core-content";
import { isCoreWordsPackage } from "./core-word-practice";
import {
  LEARNING_WORD_COLLECTIONS,
  getLearningWordCollection,
} from "./german-learning-content";

/** In den Wortboxen ausgeschlossen (Befund E-005). */
const NOT_IN_BOX = new Set(["Dieb"]);

describe("Kernwörter als Wortboxen (Entscheidung 102)", () => {
  const packages = deliveredCorePackages().filter(isCoreWordsPackage);

  it("hat je geprüftem Paket eine Wortbox mit denselben Wörtern", () => {
    expect(packages.length).toBeGreaterThan(0);
    for (const pkg of packages) {
      const box = getLearningWordCollection(
        pkg.id.replace("de-kern-", "kern-"),
      );
      expect(box, pkg.id).toMatchObject({ core: true, title: pkg.title });
      expect(box!.words, pkg.id).toEqual(
        pkg.entries
          .map((entry) => entry.word)
          .filter((word) => !NOT_IN_BOX.has(word)),
      );
    }
    expect(
      LEARNING_WORD_COLLECTIONS.filter(({ id }) => id.startsWith("kern-")),
    ).toHaveLength(packages.length);
  });

  it("stellt Grundlagen und Kernwörter vor die großen Wortbanken", () => {
    const firstBank = LEARNING_WORD_COLLECTIONS.findIndex(({ core }) => !core);
    expect(firstBank).toBe(packages.length + 1);
    expect(
      LEARNING_WORD_COLLECTIONS.slice(firstBank).some(({ core }) => core),
    ).toBe(false);
  });
});
