import { describe, expect, it } from "vitest";
import type { CoreWordsPackage } from "./content-package";
import { CORE_CONTENT_PACKAGES } from "./core-content";
import {
  availableCoreWordFormats,
  checkHeardWord,
  checkProofStep,
  contrastOptions,
  CORE_WORDS_PATH,
  heardWordHint,
  isCoreWordsPackage,
  mainPhenomenon,
  pickCoreWordRound,
  practiceSpot,
  sentenceWithGap,
  strategyHint,
  wordWithArticle,
  wordWithGap,
} from "./core-word-practice";
import { areaForPath, RELEASE_AREAS } from "./release";

const auslaut = CORE_CONTENT_PACKAGES.find(
  (pkg) => pkg.id === "de-kern-auslaut",
) as CoreWordsPackage;

const langesI = CORE_CONTENT_PACKAGES.find(
  (pkg) => pkg.id === "de-kern-langes-i",
) as CoreWordsPackage;

function entry(id: string, pkg: CoreWordsPackage = auslaut) {
  return pkg.entries.find((candidate) => candidate.id === id)!;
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

  it("prüft das gehörte Wort und nennt den passenden Hinweis", () => {
    const hund = entry("hund");
    const task = {
      entry: hund,
      spot: practiceSpot(hund, "auslaut", "listen")!,
    };
    expect(checkHeardWord(task, " Hund ")).toBe(true);
    expect(checkHeardWord(task, "hund")).toBe(false);
    const strategy = "Verlängern: Hunde. Darum schreibst du d.";
    expect(heardWordHint(task, "Hund")).toBe(strategy);
    expect(heardWordHint(task, "Hunt")).toBe(strategy);
    expect(heardWordHint(task, "hund")).toMatch(/^Fast!/);
    for (const answer of ["Hundd", "Hond"]) {
      expect(heardWordHint(task, answer)).toBe(
        "„d“ stimmt. Ein anderer Teil im Wort ist noch falsch.",
      );
    }
  });

  it("hält eine zu lange Schreibung an der Stelle nicht für richtig", () => {
    const task = {
      entry: { ...entry("hund"), word: "Kino", syllables: undefined },
      spot: {
        index: 1,
        letters: "i",
        phenomenon: "i-ohne-e" as const,
        strategy: "merken" as const,
        confusion: "ie",
      },
    };
    expect(heardWordHint(task, "Kieno")).toBe("Merken: Hier schreibst du i.");
  });

  it("zeigt in keinem Satz mit Lücke das gesuchte Wort", () => {
    for (const pkg of CORE_CONTENT_PACKAGES.filter(isCoreWordsPackage)) {
      for (const word of pkg.entries) {
        const { before, after } = sentenceWithGap(word);
        expect(before + word.word + after).toBe(word.sentence);
        expect(`${before} ${after}`.toLowerCase()).not.toContain(
          word.word.toLowerCase(),
        );
      }
    }
  });

  it("bietet Hören und Auswahl für jedes Kernwortpaket an", () => {
    for (const pkg of CORE_CONTENT_PACKAGES.filter(isCoreWordsPackage)) {
      expect(availableCoreWordFormats(pkg)).toEqual(
        expect.arrayContaining(["listen", "contrast"]),
      );
    }
  });

  it("liegt im Freigabebereich kernwoerter, frei seit Entscheidung 102", () => {
    expect(areaForPath(CORE_WORDS_PATH)).toBe("kernwoerter");
    expect(RELEASE_AREAS.kernwoerter.stage).toBe("frei");
  });

  it("übt bei ie gegen i: Kino trägt i ohne e als Gegenstelle", () => {
    expect(mainPhenomenon(langesI)).toBe("langes-i");
    const kino = practiceSpot(entry("kino", langesI), "langes-i", "contrast")!;
    expect(kino.letters).toBe("i");
    expect(contrastOptions(kino)).toEqual(["i", "ie"]);
    // Ein Zielwort ohne das Hauptphänomen bekommt keine Gegenstelle.
    expect(
      practiceSpot(
        { ...entry("kino", langesI), role: "target" },
        "langes-i",
        "contrast",
      ),
    ).toBeUndefined();
    const round = pickCoreWordRound(langesI, "contrast", () => 0.3);
    expect(round).toHaveLength(10);
    expect(round.filter((task) => task.entry.role === "contrast")).toHaveLength(
      3,
    );
  });

  it("zeigt beim Silbieren die Silben als Beweis", () => {
    const biene = entry("biene", langesI);
    const spot = practiceSpot(biene, "langes-i", "contrast")!;
    expect(strategyHint(spot, biene)).toBe(
      "Silbieren: Bie-ne. Darum schreibst du ie.",
    );
    const tier = entry("tier", langesI);
    expect(strategyHint(practiceSpot(tier, "langes-i", "proof")!, tier)).toBe(
      "Silbieren: Tiere. Darum schreibst du ie.",
    );
  });

  it("bietet nur Formate mit Aufgaben an", () => {
    expect(availableCoreWordFormats(auslaut)).toEqual([
      "listen",
      "contrast",
      "proof",
    ]);
    expect(
      availableCoreWordFormats({
        entries: langesI.entries.filter((candidate) =>
          candidate.spots.every((spot) => !spot.proof),
        ),
      }),
    ).toEqual(["listen", "contrast"]);
    expect(availableCoreWordFormats({ entries: [] })).toEqual([]);
  });

  it("übt Doppelkonsonant gegen einfachen Konsonanten", () => {
    const pkg = CORE_CONTENT_PACKAGES.find(
      (candidate) => candidate.id === "de-kern-doppelkonsonant",
    ) as CoreWordsPackage;
    expect(mainPhenomenon(pkg)).toBe("doppelkonsonant");
    const name = entry("name", pkg);
    const sonne = entry("sonne", pkg);
    expect(
      contrastOptions(practiceSpot(name, "doppelkonsonant", "contrast")!),
    ).toEqual(["m", "mm"]);
    const spot = practiceSpot(sonne, "doppelkonsonant", "contrast")!;
    expect(strategyHint(spot, sonne)).toBe(
      "Silbieren: Son-ne. Kurzes o, darum nn.",
    );
    expect(pickCoreWordRound(pkg, "contrast", () => 0.4)).toHaveLength(10);
  });

  it.each(
    CORE_CONTENT_PACKAGES.filter(isCoreWordsPackage).map(
      (pkg) => [pkg.id, pkg] as const,
    ),
  )("%s ergibt eine Kontrastrunde mit zehn Wörtern", (_id, pkg) => {
    const round = pickCoreWordRound(pkg, "contrast", () => 0.3);
    expect(round).toHaveLength(10);
    expect(
      round.filter((task) => task.entry.role === "contrast").length,
    ).toBeGreaterThanOrEqual(3);
  });

  it("nennt bei ck, tz und Doppelkonsonant den Vokal davor (Entscheidung 100)", () => {
    const pkg = (id: string) =>
      CORE_CONTENT_PACKAGES.find(
        (candidate) => candidate.id === id,
      ) as CoreWordsPackage;
    const hint = (id: string, word: string) => {
      const target = entry(word, pkg(id));
      return strategyHint(target.spots[0]!, target);
    };
    expect(hint("de-kern-ck", "jacke")).toBe(
      "Silbieren: Ja-cke. Kurzes a, darum ck.",
    );
    expect(hint("de-kern-ck", "haken")).toBe(
      "Silbieren: Ha-ken. Langes a, darum k.",
    );
    expect(hint("de-kern-ck", "pauke")).toBe(
      "Silbieren: Pau-ke. Nach au schreibst du k.",
    );
    expect(hint("de-kern-ck", "schrank")).toBe(
      "Silbieren: Schränke. Nach n steht nie ck.",
    );
    expect(hint("de-kern-tz", "platz")).toBe(
      "Silbieren: Plätze. Kurzes a, darum tz.",
    );
    expect(hint("de-kern-tz", "weizen")).toBe(
      "Silbieren: Wei-zen. Nach ei schreibst du z.",
    );
    expect(hint("de-kern-doppelkonsonant", "name")).toBe(
      "Silbieren: Na-me. Langes a, darum m.",
    );
    // Andere Phänomene bleiben ohne Vokalgrund.
    expect(hint("de-kern-auslaut", "hund")).toBe(
      "Verlängern: Hunde. Darum schreibst du d.",
    );
  });
});
