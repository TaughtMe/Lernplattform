import { describe, expect, it } from "vitest";
import type { CoreWordsPackage } from "./content-package";
import { CORE_CONTENT_PACKAGES } from "./core-content";
import {
  checkProofStep,
  contrastOptions,
  CORE_WORDS_PATH,
  isCoreWordsPackage,
  mainPhenomenon,
  pickCoreWordRound,
  practiceSpot,
  strategyHint,
  wordWithArticle,
  wordWithGap,
} from "./core-word-practice";
import { areaForPath, RELEASE_AREAS } from "./release";

const auslaut = CORE_CONTENT_PACKAGES.find(
  (pkg) => pkg.id === "de-kern-auslaut",
) as CoreWordsPackage;

function entry(id: string) {
  return auslaut.entries.find((candidate) => candidate.id === id)!;
}

describe("Kernwörter üben (R20-6, R20-7)", () => {
  it("erkennt Kernwortpakete und ihr Hauptphänomen", () => {
    expect(isCoreWordsPackage(auslaut)).toBe(true);
    expect(mainPhenomenon(auslaut)).toBe("auslaut");
    expect(mainPhenomenon({ entries: [] })).toBeUndefined();
  });

  it("übt bei Lied die Auslautstelle, nicht das ie", () => {
    const spot = practiceSpot(entry("lied"), "auslaut", "contrast")!;
    expect(spot.letters).toBe("d");
    expect(wordWithGap("Lied", spot)).toEqual({ before: "Lie", after: "" });
  });

  it("mischt etwa ein Drittel Kontrastwörter in die Runde", () => {
    for (const seed of [0, 0.3, 0.7, 0.99]) {
      const round = pickCoreWordRound(auslaut, "contrast", () => seed);
      expect(round).toHaveLength(10);
      expect(
        round.filter((task) => task.entry.role === "contrast"),
      ).toHaveLength(3);
      expect(new Set(round.map((task) => task.entry.id)).size).toBe(10);
    }
  });

  it("füllt mit der anderen Rolle auf, wenn Wörter fehlen", () => {
    const fewTargets = {
      entries: auslaut.entries.filter(
        (candidate) => candidate.role === "contrast" || candidate.id === "hund",
      ),
    };
    const round = pickCoreWordRound(fewTargets, "proof", () => 0.5);
    expect(round).toHaveLength(10);
    expect(round.filter((task) => task.entry.role === "target")).toHaveLength(
      1,
    );
  });

  it("bietet richtige Schreibung und Verwechslung alphabetisch an", () => {
    const hund = practiceSpot(entry("hund"), "auslaut", "contrast")!;
    const bunt = practiceSpot(entry("bunt"), "auslaut", "contrast")!;
    expect(contrastOptions(hund)).toEqual(["d", "t"]);
    expect(contrastOptions(bunt)).toEqual(["d", "t"]);
  });

  it("nennt Strategie und Beweiswort", () => {
    const spot = practiceSpot(entry("hund"), "auslaut", "proof")!;
    expect(strategyHint(spot)).toBe("Verlängern: Hunde. Darum schreibst du d.");
    expect(
      strategyHint({ ...spot, strategy: "merken", proof: undefined }),
    ).toBe("Merken: Hier schreibst du d.");
    expect(wordWithArticle(entry("hund"))).toBe("der Hund");
    expect(wordWithArticle(entry("bunt"))).toBe("bunt");
  });

  it("prüft erst das Beweiswort, dann das Wort, mit Großschreibung", () => {
    const hund = entry("hund");
    const task = { entry: hund, spot: practiceSpot(hund, "auslaut", "proof")! };
    expect(checkProofStep(task, "proof", " Hunde ")).toBe(true);
    expect(checkProofStep(task, "proof", "hunde")).toBe(false);
    expect(checkProofStep(task, "word", "Hund")).toBe(true);
    expect(checkProofStep(task, "word", "Hunt")).toBe(false);
  });

  it("liegt im Freigabebereich kernwoerter, zunächst als Vorschau", () => {
    expect(areaForPath(CORE_WORDS_PATH)).toBe("kernwoerter");
    expect(RELEASE_AREAS.kernwoerter.stage).toBe("vorschau");
  });
});
