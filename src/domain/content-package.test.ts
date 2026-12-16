import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  contentEntryKey,
  contentPackageSchema,
  contentReviewMarkdown,
  deliverableContentPackages,
  type ContentPackage,
} from "./content-package";
import { CORE_CONTENT_PACKAGES, deliveredCorePackages } from "./core-content";

const wordPairs = {
  format: 1,
  id: "en-grundlagen-schule",
  revision: 1,
  title: "In der Schule",
  kind: "word-pairs",
  subskill: "Schule",
  stage: "Grundlagen",
  source: "core",
  license: "CC BY-SA 4.0",
  review: null,
  promptLocale: "de-DE",
  answerLocale: "en-GB",
  entries: [
    {
      id: "pencil",
      prompt: "der Bleistift",
      answer: "pencil",
      partOfSpeech: "noun",
      sentence: "I write with a pencil.",
      gap: "pencil",
    },
    {
      id: "go",
      prompt: "gehen",
      answer: "go",
      partOfSpeech: "verb",
      forms: ["go", "went", "gone"],
    },
    { id: "ruler", prompt: "das Lineal", answer: "ruler" },
  ],
} as const;

const coreWords = {
  format: 1,
  id: "de-ck-tz",
  revision: 2,
  title: "ck und tz",
  kind: "core-words",
  subskill: "ck und tz",
  stage: "B",
  source: "core",
  license: "CC BY-SA 4.0",
  review: { at: "2026-11-30", by: "Prüferin" },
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
} as const;

describe("Inhaltspaket (F30-1, R23-1)", () => {
  it("liest Wortpaare mit freiwilligen Satzfeldern und Kernwörter", () => {
    expect(contentPackageSchema.parse(wordPairs).entries).toHaveLength(3);
    expect(contentPackageSchema.parse(coreWords).kind).toBe("core-words");
  });

  it("lehnt doppelte Kennungen, fremde Lizenz und unbekannte Felder ab", () => {
    const twice = {
      ...wordPairs,
      entries: [wordPairs.entries[2], wordPairs.entries[2]],
    };
    expect(contentPackageSchema.safeParse(twice).success).toBe(false);
    expect(
      contentPackageSchema.safeParse({ ...wordPairs, license: "CC BY 4.0" })
        .success,
    ).toBe(false);
    expect(
      contentPackageSchema.safeParse({ ...coreWords, grade: 5 }).success,
    ).toBe(false);
    expect(
      contentPackageSchema.safeParse({ ...coreWords, id: "Großes Paket" })
        .success,
    ).toBe(false);
  });

  it("verlangt für eine Lücke einen Satz, der sie enthält", () => {
    const entry = { id: "pen", prompt: "der Stift", answer: "pen" };
    const withGap = (extra: object) => ({
      ...wordPairs,
      entries: [{ ...entry, ...extra }],
    });
    expect(
      contentPackageSchema.safeParse(withGap({ gap: "pen" })).success,
    ).toBe(false);
    expect(
      contentPackageSchema.safeParse(
        withGap({ sentence: "I have a ruler.", gap: "pen" }),
      ).success,
    ).toBe(false);
    expect(
      contentPackageSchema.safeParse(
        withGap({ sentence: "I have a pen.", gap: "pen" }),
      ).success,
    ).toBe(true);
  });

  it("liefert nur geprüfte Pakete aus", () => {
    const packages = [wordPairs, coreWords].map((pkg) =>
      contentPackageSchema.parse(pkg),
    );
    expect(deliverableContentPackages(packages).map((pkg) => pkg.id)).toEqual([
      "de-ck-tz",
    ]);
  });

  it("bildet stabile Schlüssel aus Paket- und Eintragskennung", () => {
    const pkg = contentPackageSchema.parse(wordPairs);
    expect(contentEntryKey(pkg, pkg.entries[0]!)).toBe(
      "core:en-grundlagen-schule:pencil",
    );
    expect(
      contentEntryKey({ ...pkg, revision: 7 } as ContentPackage, {
        id: "pencil",
      }),
    ).toBe("core:en-grundlagen-schule:pencil");
  });

  it("schreibt die Prüfliste als Tabelle", () => {
    const packages = [wordPairs, coreWords].map((pkg) =>
      contentPackageSchema.parse(pkg),
    );
    expect(contentReviewMarkdown([])).toBe("Noch keine Pakete.");
    expect(contentReviewMarkdown(packages).split("\n").slice(2)).toEqual([
      "| `de-ck-tz` | 2 | ck und tz | Kernwörter | ck und tz | B | 1 | 2026-11-30, Prüferin |",
      "| `en-grundlagen-schule` | 1 | In der Schule | Wortpaare | Schule | Grundlagen | 3 | offen |",
    ]);
  });
});

/** Tabellenzeilen ohne die Ausrichtung, die Prettier einfügt. */
function normalizeTable(markdown: string) {
  return markdown
    .trim()
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/\s*\|\s*/gu, "|")
        .replace(/-{3,}/gu, "---"),
    )
    .join("\n");
}

describe("Mitgelieferte Pakete in content/pakete", () => {
  const files = readdirSync("content/pakete").filter((file) =>
    file.endsWith(".json"),
  );

  it("sind alle gültig und in core-content.ts eingetragen", () => {
    const fromFiles = files.map((file) =>
      contentPackageSchema.parse(
        JSON.parse(readFileSync(`content/pakete/${file}`, "utf8")),
      ),
    );
    expect(fromFiles.map((pkg) => `${pkg.id}.json`).sort()).toEqual(
      [...files].sort(),
    );
    expect(CORE_CONTENT_PACKAGES.map((pkg) => pkg.id).sort()).toEqual(
      fromFiles.map((pkg) => pkg.id).sort(),
    );
  });

  it("gehen nur geprüft an die Oberfläche", () => {
    expect(deliveredCorePackages().every((pkg) => pkg.review !== null)).toBe(
      true,
    );
  });

  it("stimmen mit der Prüfliste in content/README.md überein", () => {
    const readme = readFileSync("content/README.md", "utf8");
    const match = readme.match(
      /<!-- pruefliste:start -->([\s\S]*?)<!-- pruefliste:end -->/u,
    );
    expect(
      match,
      "content/README.md braucht die Prüflisten-Marker.",
    ).not.toBeNull();
    expect(
      normalizeTable(match![1]!),
      "Die Prüfliste weicht von content/pakete ab. Ausgabe von " +
        "contentReviewMarkdown() zwischen die Marker setzen.",
    ).toBe(normalizeTable(contentReviewMarkdown(CORE_CONTENT_PACKAGES)));
  });
});
