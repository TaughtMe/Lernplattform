import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contentPackageSchema, type CoreWordsPackage } from "./content-package";
import { CORE_CONTENT_PACKAGES } from "./core-content";
import {
  coreWordEntrySchema,
  coreWordReviewMarkdown,
  coreWordSpotDeviations,
  markedCoreWord,
  suggestCoreWordSpots,
  type CoreWordEntry,
} from "./core-word";

const hund = {
  id: "hund",
  word: "Hund",
  partOfSpeech: "noun",
  article: "der",
  level: "Grundlagen",
  role: "target",
  spots: [
    {
      index: 3,
      letters: "d",
      phenomenon: "auslaut",
      strategy: "verlaengern",
      proof: "Hunde",
      confusion: "t",
    },
  ],
  contrast: "bunt",
  sentence: "Der Hund wartet vor der Tür.",
} as const;

const bunt = {
  id: "bunt",
  word: "bunt",
  partOfSpeech: "adjective",
  level: "Grundlagen",
  role: "contrast",
  spots: [
    {
      index: 3,
      letters: "t",
      phenomenon: "auslaut",
      strategy: "verlaengern",
      proof: "bunte",
      confusion: "d",
    },
  ],
  sentence: "Die Wand ist bunt.",
} as const;

const fahrrad = {
  id: "fahrrad",
  word: "Fahrrad",
  partOfSpeech: "noun",
  article: "das",
  level: "Grundlagen",
  role: "target",
  syllables: "Fahr-rad",
  spots: [
    {
      index: 2,
      letters: "h",
      phenomenon: "dehnungs-h",
      strategy: "merken",
      confusion: "",
    },
    {
      index: 3,
      letters: "rr",
      phenomenon: "fuge",
      strategy: "zerlegen",
      confusion: "r",
    },
    {
      index: 6,
      letters: "d",
      phenomenon: "auslaut",
      strategy: "verlaengern",
      proof: "Räder",
      confusion: "t",
    },
  ],
  sentence: "Mein Fahrrad steht im Hof.",
} as const;

function pkg(entries: readonly unknown[]) {
  return {
    format: 1,
    id: "de-kern-test",
    revision: 1,
    title: "Test",
    kind: "core-words",
    subskill: "Auslaut",
    stage: "C",
    source: "core",
    license: "CC BY-SA 4.0",
    review: null,
    locale: "de-DE",
    entries,
  };
}

function messages(entry: unknown): string[] {
  const result = coreWordEntrySchema.safeParse(entry);
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe("Kernwort (R20-2)", () => {
  it("nimmt die Beispiele aus Bericht 20, 4.3 an", () => {
    expect(messages(hund)).toEqual([]);
    expect(messages(bunt)).toEqual([]);
    expect(messages(fahrrad)).toEqual([]);
  });

  it("prüft Stelle, Beweiswort und Verwechslung", () => {
    const spot = hund.spots[0];
    expect(messages({ ...hund, spots: [{ ...spot, index: 2 }] })).toContain(
      "An Stelle 2 steht nicht „d“.",
    );
    expect(
      messages({ ...hund, spots: [{ ...spot, proof: undefined }] }),
    ).toContain("Verlängern braucht ein Beweiswort.");
    expect(
      messages({ ...hund, spots: [{ ...spot, confusion: "d" }] }),
    ).toContain("Die Verwechslung gleicht der richtigen Schreibung.");
    expect(
      messages({
        ...fahrrad,
        spots: [
          fahrrad.spots[1],
          { ...fahrrad.spots[1], index: 4, letters: "r" },
        ],
      }),
    ).toContain("Stellen überlappen sich.");
  });

  it("verlangt Artikel nur bei Nomen und den Satz mit dem Wort", () => {
    expect(messages({ ...hund, article: undefined })).toContain(
      "Ein Nomen braucht einen Artikel.",
    );
    expect(messages({ ...bunt, article: "das" })).toContain(
      "Nur Nomen haben einen Artikel.",
    );
    expect(messages({ ...hund, sentence: "Die Hunde bellen." })).toContain(
      "Der Satz enthält „Hund“ nicht genau so.",
    );
    expect(messages({ ...fahrrad, syllables: "Fah-rad" })).toContain(
      "Die Silben ergeben zusammen nicht das Wort.",
    );
    expect(messages({ ...bunt, contrast: "hund" })).toContain(
      "Ein Kontrastwort verweist nicht selbst auf ein Kontrastwort.",
    );
  });

  it("prüft im Paket Kontrastverweise und doppelte Wörter", () => {
    expect(contentPackageSchema.safeParse(pkg([hund, bunt])).success).toBe(
      true,
    );
    const missing = contentPackageSchema.safeParse(pkg([hund]));
    expect(missing.error?.issues.map((i) => i.message)).toContain(
      "„bunt“ ist kein Kontrastwort in diesem Paket.",
    );
    const twice = contentPackageSchema.safeParse(
      pkg([hund, bunt, { ...bunt, id: "bunt-2" }]),
    );
    expect(twice.error?.issues.map((i) => i.message)).toContain(
      "„bunt“ kommt doppelt vor.",
    );
  });
});

describe("Regelmuster (Vorschlag)", () => {
  it("schlägt typische Stellen vor", () => {
    expect(suggestCoreWordSpots("Hund")).toEqual([
      {
        index: 3,
        letters: "d",
        phenomenon: "auslaut",
        strategy: "verlaengern",
        confusion: "t",
      },
    ]);
    expect(
      suggestCoreWordSpots("Biene").map((s) => [s.letters, s.phenomenon]),
    ).toEqual([["ie", "langes-i"]]);
    expect(
      suggestCoreWordSpots("Bäume").map((s) => [s.letters, s.confusion]),
    ).toEqual([["äu", "eu"]]);
    expect(
      suggestCoreWordSpots("Fahrrad").map((s) => [s.letters, s.phenomenon]),
    ).toEqual([
      ["h", "dehnungs-h"],
      ["rr", "doppelkonsonant"],
      ["d", "auslaut"],
    ]);
    expect(suggestCoreWordSpots("Kino")).toEqual([]);
  });

  it("zeigt Abweichungen zwischen Eintrag und Vorschlag", () => {
    const entry = coreWordEntrySchema.parse(fahrrad) as CoreWordEntry;
    const { extra, missing } = coreWordSpotDeviations(entry);
    expect(extra.map((s) => s.phenomenon)).toEqual(["fuge"]);
    expect(missing.map((s) => s.phenomenon)).toEqual(["doppelkonsonant"]);
  });

  it("markiert Stellen im Wort", () => {
    expect(markedCoreWord("Fahrrad", fahrrad.spots)).toBe("Fa[h][rr]a[d]");
  });
});

describe("Prüftabellen in content/pruefung", () => {
  const corePackages = CORE_CONTENT_PACKAGES.filter(
    (candidate): candidate is CoreWordsPackage =>
      candidate.kind === "core-words",
  );

  it.each(corePackages.map((candidate) => [candidate.id, candidate] as const))(
    "%s stimmt mit dem Paket überein",
    (id, candidate) => {
      const path = `content/pruefung/${id}.md`;
      const expected = coreWordReviewMarkdown(candidate);
      // Neu erzeugen: UPDATE_PRUEFUNG=1 npx vitest run src/domain/core-word.test.ts
      if (process.env["UPDATE_PRUEFUNG"] === "1") writeFileSync(path, expected);
      expect(existsSync(path), `${path} fehlt.`).toBe(true);
      expect(
        readFileSync(path, "utf8"),
        `${path} weicht vom Paket ab. Neu erzeugen mit UPDATE_PRUEFUNG=1.`,
      ).toBe(expected);
    },
  );
});
