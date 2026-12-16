import { describe, expect, it } from "vitest";
import { contentPackageSchema } from "./content-package";
import { CORE_CONTENT_PACKAGES } from "./core-content";
import {
  advanceCoreRound,
  checkCoreAnswer,
  coreLearningBoxSource,
  corePackageToBundle,
  coreVocabularyCatalog,
  isCoreCatalogId,
  isWordPairsPackage,
} from "./core-vocabulary";

const pkg = contentPackageSchema.parse({
  format: 1,
  id: "en-grundlagen-test",
  revision: 3,
  title: "Test",
  kind: "word-pairs",
  subskill: "Test",
  stage: "Grundlagen",
  source: "core",
  license: "CC BY-SA 4.0",
  review: { at: "2026-12-03", by: "Prüferin" },
  promptLocale: "de-DE",
  answerLocale: "en-GB",
  entries: [
    {
      id: "rubber",
      prompt: "der Radiergummi",
      answer: "rubber",
      answerAlternatives: ["eraser"],
    },
    { id: "monday", prompt: "der Montag", answer: "Monday" },
  ],
});

describe("Mitgelieferte Vokabelthemen (R23-4)", () => {
  it("baut ein Lernpaket mit stabilen Kennungen und der Paketrevision", () => {
    if (!isWordPairsPackage(pkg)) throw new Error("Wortpaare erwartet");
    const bundle = corePackageToBundle(pkg, "2026-12-03T08:00:00.000Z");
    expect(bundle.revision).toBe(3);
    expect(bundle.vocabulary.map((item) => item.id)).toEqual([
      "core:en-grundlagen-test:rubber",
      "core:en-grundlagen-test:monday",
    ]);
    expect(bundle.vocabulary[0]).toMatchObject({
      sourceId: "core:en-grundlagen-test:rubber",
      sourceRevision: 3,
      prompt: { text: "der Radiergummi", locale: "de-DE" },
      answer: { text: "rubber", locale: "en-GB", alternatives: ["eraser"] },
    });
    expect(bundle.stacks[0]?.title).toBe("Test");
    expect(coreLearningBoxSource(pkg)).toEqual({
      kind: "import",
      sourceId: "core:en-grundlagen-test",
    });
  });

  it("nimmt Alternativen an und sieht über Groß- und Kleinschreibung hinweg", () => {
    if (!isWordPairsPackage(pkg)) throw new Error("Wortpaare erwartet");
    const [rubber, monday] = pkg.entries;
    expect(checkCoreAnswer(pkg, rubber!, " eraser ")).toBe(true);
    expect(checkCoreAnswer(pkg, rubber!, "Rubber")).toBe(true);
    expect(checkCoreAnswer(pkg, monday!, "monday")).toBe(true);
    expect(checkCoreAnswer(pkg, monday!, "")).toBe(false);
    expect(checkCoreAnswer(pkg, monday!, "Sunday")).toBe(false);
  });

  it("wiederholt Fehler am Ende der Runde, bis sie sitzen", () => {
    expect(advanceCoreRound([0, 1, 2], true)).toEqual([1, 2]);
    expect(advanceCoreRound([1, 2], false)).toEqual([2, 1]);
    expect(advanceCoreRound([1], true)).toEqual([]);
    expect(advanceCoreRound([], true)).toEqual([]);
  });

  it("baut aus jedem mitgelieferten Thema ein gültiges Lernpaket", () => {
    for (const core of CORE_CONTENT_PACKAGES.filter(isWordPairsPackage)) {
      expect(
        corePackageToBundle(core, "2026-12-03T08:00:00.000Z").vocabulary,
      ).toHaveLength(core.entries.length);
    }
  });
});

describe("Grundwortschatz im Live-Raum (R23-19)", () => {
  it("zeigt ein Thema als Katalogpaket mit Englisch links und Deutsch rechts", () => {
    const [entry] = coreVocabularyCatalog([pkg]);
    expect(entry).toMatchObject({
      id: "core:en-grundlagen-test",
      title: "Grundwortschatz · Test",
      promptLocale: "en-GB",
      answerLocale: "de-DE",
      count: 2,
      updatedAt: "2026-12-03T00:00:00.000Z",
    });
    expect(entry!.groups).toHaveLength(1);
    expect(entry!.groups[0]!.pairs[0]).toEqual({
      key: "core:en-grundlagen-test:0",
      pair: {
        id: "core:en-grundlagen-test:rubber",
        left: { primary: "rubber", alternatives: ["eraser"] },
        right: { primary: "der Radiergummi", alternatives: [] },
      },
    });
    expect(isCoreCatalogId(entry!.id)).toBe(true);
    expect(isCoreCatalogId("paket-1")).toBe(false);
  });

  it("lässt Kernwörter-Pakete weg", () => {
    const coreWords = contentPackageSchema.parse({
      format: 1,
      id: "de-ck-tz",
      revision: 1,
      title: "ck und tz",
      kind: "core-words",
      subskill: "ck und tz",
      stage: "B",
      source: "core",
      license: "CC BY-SA 4.0",
      review: null,
      locale: "de-DE",
      entries: [
        {
          id: "glueck",
          word: "Glück",
          partOfSpeech: "noun",
          article: "das",
          level: "Grundlagen",
          role: "target",
          spots: [
            {
              index: 3,
              letters: "ck",
              phenomenon: "ck",
              strategy: "silbieren",
              confusion: "k",
            },
          ],
          sentence: "Wir haben Glück gehabt.",
        },
      ],
    });
    expect(coreVocabularyCatalog([coreWords])).toEqual([]);
  });
});
