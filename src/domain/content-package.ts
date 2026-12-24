import * as z from "zod";
import { coreWordEntrySchema, coreWordPackageProblems } from "./core-word";
import { commaPositions, tokenizeText, wordsOf } from "./text-compare";

/**
 * Ein Inhaltspaket für mitgelieferte Inhalte (F30-1, R23-1).
 *
 * Gemeinsame Kopffelder: Kennung, Revision, Teilkompetenz, Stufe, Quelle,
 * Lizenz, geprüft am und durch (Bericht 30, 4.2). Der Rumpf bleibt fachlich:
 * Wortpaare für Vokabeln, Kernwörter für Rechtschreibung (Modell in
 * `core-word.ts`, R20-2), Sätze für Großschreibung und das/dass
 * (Entscheidung 91). Satz und Lücke sind bei
 * Wortpaaren freiwillig (Red-Team-Kürzung zu R23-1).
 *
 * Die Pakete liegen als JSON-Dateien in `content/pakete/` (Inhalte in eigenen
 * Dateien, Entscheidung 72). Ungeprüftes wird nicht ausgeliefert
 * (Nachtrag 2, Nr. 4): Nur Pakete mit `review` gehen an die Oberfläche.
 */

export const CONTENT_PACKAGE_FORMAT = 1 as const;
export const CONTENT_LICENSE = "CC BY-SA 4.0" as const;

/** Höchstzahl der Einträge je Paket; ein Thema hat etwa 25. */
export const CONTENT_PACKAGE_MAX_ENTRIES = 500;

/** Kleinbuchstaben, Ziffern und Bindestriche; ändert sich nie. */
const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u, {
    message: "Kennungen bestehen aus a–z, 0–9 und Bindestrichen.",
  })
  .max(80);

const textSchema = z.string().trim().min(1).max(200);
const sentenceSchema = z.string().trim().min(1).max(300);
const localeSchema = z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/u);
const dateSchema = z.iso.date();

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "phrase",
  "other",
] as const;

export const PART_OF_SPEECH_LABELS: Record<
  (typeof PARTS_OF_SPEECH)[number],
  string
> = {
  noun: "Nomen",
  verb: "Verb",
  adjective: "Adjektiv",
  adverb: "Adverb",
  phrase: "Wendung",
  other: "anderes",
};

const reviewSchema = z
  .object({
    at: dateSchema,
    by: textSchema,
  })
  .strict();

const wordPairEntrySchema = z
  .object({
    /** Stabil über Revisionen; trägt später den Lernstand (Bericht 40, 41). */
    id: slugSchema,
    prompt: textSchema,
    answer: textSchema,
    promptAlternatives: z.array(textSchema).max(10).optional(),
    answerAlternatives: z.array(textSchema).max(10).optional(),
    partOfSpeech: z.enum(PARTS_OF_SPEECH).optional(),
    /** Formenreihe, z. B. „go – went – gone“ (R23-9). */
    forms: z.array(textSchema).min(2).max(6).optional(),
    /** Beispielsatz in der Antwortsprache. */
    sentence: sentenceSchema.optional(),
    /** Das Wort im Satz, das beim Lückensatz fehlt (R23-5). */
    gap: textSchema.optional(),
  })
  .strict()
  .superRefine((entry, context) => {
    if (entry.gap === undefined) return;
    if (entry.sentence === undefined) {
      context.addIssue({
        code: "custom",
        path: ["gap"],
        message: "Eine Lücke braucht einen Satz.",
      });
    } else if (!entry.sentence.includes(entry.gap)) {
      context.addIssue({
        code: "custom",
        path: ["gap"],
        message: "Die Lücke muss im Satz vorkommen.",
      });
    }
  });

const headerShape = {
  format: z.literal(CONTENT_PACKAGE_FORMAT),
  id: slugSchema,
  /** Steigt bei jeder inhaltlichen Änderung; Kennungen bleiben. */
  revision: z.number().int().min(1).max(10_000),
  title: textSchema,
  /** Teilkompetenz: Thema (Vokabeln) oder Phänomen (Rechtschreibung). */
  subskill: textSchema,
  /** Platz im Lernpfad, ohne Jahrgang (z. B. „Grundlagen“, „B“). */
  stage: z.string().trim().min(1).max(40),
  source: z.literal("core"),
  license: z.literal(CONTENT_LICENSE),
  /** `null`, solange niemand das Paket geprüft hat. */
  review: reviewSchema.nullable(),
};

function uniqueIds(
  values: readonly { id: string }[],
  context: z.RefinementCtx,
  path: string,
) {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    if (seen.has(value.id)) {
      context.addIssue({
        code: "custom",
        path: [path, index, "id"],
        message: `Die Kennung „${value.id}“ kommt doppelt vor.`,
      });
    }
    seen.add(value.id);
  });
}

const wordPairsPackageSchema = z
  .object({
    ...headerShape,
    kind: z.literal("word-pairs"),
    promptLocale: localeSchema,
    answerLocale: localeSchema,
    entries: z
      .array(wordPairEntrySchema)
      .min(1)
      .max(CONTENT_PACKAGE_MAX_ENTRIES),
  })
  .strict()
  .superRefine((pkg, context) => uniqueIds(pkg.entries, context, "entries"));

const coreWordsPackageSchema = z
  .object({
    ...headerShape,
    kind: z.literal("core-words"),
    locale: localeSchema,
    entries: z
      .array(coreWordEntrySchema)
      .min(1)
      .max(CONTENT_PACKAGE_MAX_ENTRIES),
  })
  .strict()
  .superRefine((pkg, context) => {
    uniqueIds(pkg.entries, context, "entries");
    for (const issue of coreWordPackageProblems(pkg.entries)) {
      context.addIssue({ code: "custom", ...issue });
    }
  });

/**
 * Teilkompetenzen der Satzpakete (docs/umsetzungsplan-grossschreibung-das-dass.md,
 * Abschnitt 4): GS = Großschreibung, DD = das/dass. GS-5 und GS-6 sind die
 * Gegenbeispiele, bei denen klein richtig ist (Verb, Adjektiv, Adverb; Adjektiv
 * zwischen Begleiter und Nomen). KO = Komma (Abschnitt 14): Die Stelle liegt
 * vor dem Wort mit dieser Nummer. KO-1, KO-3 und KO-4 verlangen dort ein
 * Komma, KO-2, KO-5 und KO-6 sind die Gegenbeispiele ohne Komma.
 */
export const SENTENCE_SKILLS = [
  "GS-1",
  "GS-2",
  "GS-3",
  "GS-4",
  "GS-5",
  "GS-6",
  "DD-1",
  "DD-2",
  "KO-1",
  "KO-2",
  "KO-3",
  "KO-4",
  "KO-5",
  "KO-6",
] as const;
export type SentenceSkill = (typeof SENTENCE_SKILLS)[number];

/** Ist die Teilkompetenz eine Kommastelle? */
export function isCommaSkill(skill: SentenceSkill): boolean {
  return skill.startsWith("KO-");
}

/** Kommastellen, an denen ein Komma stehen muss. */
export function skillNeedsComma(skill: SentenceSkill): boolean {
  return skill === "KO-1" || skill === "KO-3" || skill === "KO-4";
}

/** Längster Satz eines Satzpakets in Wörtern. */
export const SENTENCE_MAX_WORDS = 12;

const sentenceFocusSchema = z
  .object({
    /** Wortnummer im Satz, ab 0, gezählt wie `tokenizeText`. */
    index: z
      .number()
      .int()
      .min(0)
      .max(SENTENCE_MAX_WORDS - 1),
    skill: z.enum(SENTENCE_SKILLS),
  })
  .strict();

const sentenceEntrySchema = z
  .object({
    id: slugSchema,
    /** Der Satz, genau wie er geschrieben werden soll. */
    text: z.string().trim().min(1).max(160),
    /** Die geübten Stellen. */
    focus: z.array(sentenceFocusSchema).min(1).max(3),
  })
  .strict()
  .superRefine((entry, context) => {
    const words = wordsOf(tokenizeText(entry.text));
    if (words.length > SENTENCE_MAX_WORDS) {
      context.addIssue({
        code: "custom",
        path: ["text"],
        message: `Ein Satz hat höchstens ${SENTENCE_MAX_WORDS} Wörter.`,
      });
    }
    const commas = commaPositions(entry.text);
    const seen = new Set<number>();
    entry.focus.forEach((focus, position) => {
      const path = ["focus", position, "index"];
      const word = words[focus.index];
      if (word === undefined) {
        context.addIssue({
          code: "custom",
          path,
          message: "Die Stelle liegt außerhalb des Satzes.",
        });
        return;
      }
      if (seen.has(focus.index)) {
        context.addIssue({
          code: "custom",
          path,
          message: "Eine Stelle kommt doppelt vor.",
        });
      }
      seen.add(focus.index);
      const problem = isCommaSkill(focus.skill)
        ? commaProblem(focus.skill, focus.index, word, commas)
        : focusProblem(focus.skill, focus.index, word);
      if (problem) context.addIssue({ code: "custom", path, message: problem });
    });
    // Beim Kommasetzen zählt jedes Komma: Zu jedem gehört eine Probe.
    if (
      entry.focus.some((focus) => isCommaSkill(focus.skill)) &&
      commas.some((index) => !seen.has(index))
    ) {
      context.addIssue({
        code: "custom",
        path: ["focus"],
        message: "Jedes Komma im Satz braucht eine Stelle.",
      });
    }
  });

/** Passt die Kommastelle zum Satz? Sie liegt vor dem Wort `index`. */
function commaProblem(
  skill: SentenceSkill,
  index: number,
  word: string,
  commas: readonly number[],
): string | null {
  if (index === 0) return `${skill} steht nicht vor dem ersten Wort.`;
  if (skillNeedsComma(skill) !== commas.includes(index)) {
    return skillNeedsComma(skill)
      ? `${skill} braucht ein Komma vor dem Wort.`
      : `${skill} steht nur an Stellen ohne Komma.`;
  }
  if (skill === "KO-2" && word !== "und" && word !== "oder") {
    return "KO-2 steht nur vor „und“ oder „oder“.";
  }
  if (skill === "KO-3" && word !== "aber" && word !== "sondern") {
    return "KO-3 steht nur vor „aber“ oder „sondern“.";
  }
  return null;
}

function startsUpper(word: string) {
  const first = Array.from(word)[0] ?? "";
  return first !== first.toLocaleLowerCase("de-DE");
}

/** Passt die Teilkompetenz zum Wort an der Stelle? */
function focusProblem(
  skill: SentenceSkill,
  index: number,
  word: string,
): string | null {
  const lower = word.toLocaleLowerCase("de-DE");
  switch (skill) {
    case "DD-1":
      return lower === "das" ? null : "DD-1 steht nur auf „das“.";
    case "DD-2":
      return lower === "dass" ? null : "DD-2 steht nur auf „dass“.";
    case "GS-1":
      return index === 0 && startsUpper(word)
        ? null
        : "GS-1 steht auf dem großen ersten Wort.";
    case "GS-5":
    case "GS-6":
      if (index === 0) return `${skill} steht nicht auf dem ersten Wort.`;
      return startsUpper(word)
        ? `${skill} steht nur auf kleingeschriebenen Wörtern.`
        : null;
    default:
      // Am Satzanfang prüfte die Stelle den Satzanfang, nicht das Nomen.
      if (index === 0) return `${skill} steht nicht auf dem ersten Wort.`;
      return startsUpper(word)
        ? null
        : `${skill} steht nur auf großgeschriebenen Wörtern.`;
  }
}

const sentencesPackageSchema = z
  .object({
    ...headerShape,
    kind: z.literal("sentences"),
    locale: localeSchema,
    entries: z
      .array(sentenceEntrySchema)
      .min(1)
      .max(CONTENT_PACKAGE_MAX_ENTRIES),
  })
  .strict()
  .superRefine((pkg, context) => {
    uniqueIds(pkg.entries, context, "entries");
    const texts = new Set<string>();
    pkg.entries.forEach((entry, position) => {
      if (texts.has(entry.text)) {
        context.addIssue({
          code: "custom",
          path: ["entries", position, "text"],
          message: "Der Satz kommt doppelt vor.",
        });
      }
      texts.add(entry.text);
    });
  });

export const contentPackageSchema = z.discriminatedUnion("kind", [
  wordPairsPackageSchema,
  coreWordsPackageSchema,
  sentencesPackageSchema,
]);

export type ContentPackage = z.infer<typeof contentPackageSchema>;
export type WordPairsPackage = z.infer<typeof wordPairsPackageSchema>;
export type WordPairEntry = WordPairsPackage["entries"][number];
export type CoreWordsPackage = z.infer<typeof coreWordsPackageSchema>;
export type SentencesPackage = z.infer<typeof sentencesPackageSchema>;
export type SentenceEntry = SentencesPackage["entries"][number];

/** Nur geprüfte Pakete gehen an die Oberfläche. */
export function deliverableContentPackages(
  packages: readonly ContentPackage[],
): ContentPackage[] {
  return packages.filter((pkg) => pkg.review !== null);
}

/**
 * Stabiler Schlüssel eines Eintrags über alle Pakete, z. B.
 * `core:en-grundlagen-schule:pencil`. Er bleibt bei neuen Revisionen gleich.
 */
export function contentEntryKey(
  pkg: Pick<ContentPackage, "id">,
  entry: { id: string },
): string {
  return `core:${pkg.id}:${entry.id}`;
}

/** Prüft, dass jedes Paket eine eigene Kennung hat. */
export function assertUniquePackageIds(
  packages: readonly ContentPackage[],
): void {
  const seen = new Set<string>();
  for (const pkg of packages) {
    if (seen.has(pkg.id)) {
      throw new Error(`Die Paketkennung „${pkg.id}“ kommt doppelt vor.`);
    }
    seen.add(pkg.id);
  }
}

const KIND_LABELS: Record<ContentPackage["kind"], string> = {
  "word-pairs": "Wortpaare",
  "core-words": "Kernwörter",
  sentences: "Sätze",
};

/**
 * Prüfliste als Markdown-Tabelle (F30-1: „Prüfliste als Tabelle“). Steht in
 * `content/README.md` zwischen den Markern `pruefliste:start` und `:end`.
 */
export function contentReviewMarkdown(
  packages: readonly ContentPackage[],
): string {
  if (packages.length === 0) return "Noch keine Pakete.";
  const rows = [...packages]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((pkg) =>
      [
        `\`${pkg.id}\``,
        String(pkg.revision),
        pkg.title,
        KIND_LABELS[pkg.kind],
        pkg.subskill,
        pkg.stage,
        String(pkg.entries.length),
        pkg.review ? `${pkg.review.at}, ${pkg.review.by}` : "offen",
      ].join(" | "),
    )
    .map((row) => `| ${row} |`);
  return [
    "| Paket | Revision | Titel | Art | Teilkompetenz | Stufe | Einträge | Geprüft |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
  ].join("\n");
}
