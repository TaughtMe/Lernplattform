import * as z from "zod";
import { tokenizeText, wordsOf } from "./text-compare";

/**
 * Inhaltsmodell „Kernwort“ (R20-2; Bericht 20, 4.2 und 4.3).
 *
 * Ein Kernwort kennt seine schwierigen Stellen: wo sie liegen, welches
 * Phänomen dort steckt, welche Strategie hilft, welches Beweiswort die
 * Strategie belegt und welche Verwechslung zu erwarten ist. Dazu kommen
 * Wortart, Artikel, Niveau, ein Beispielsatz und ein Kontrastwort.
 *
 * Red-Team-Kürzung: Datenmodell ja, Prüfansicht in der App nein. Geprüft wird
 * an einer erzeugten Tabelle (`coreWordReviewMarkdown`, Dateien in
 * `content/pruefung/`). Regelmuster (`suggestCoreWordSpots`) schlagen Stellen
 * vor; die Tabelle zeigt, wo die eingetragenen Stellen davon abweichen. Die
 * Lehrkraft bestätigt mit dem Prüfvermerk des Pakets.
 */

/** Phänomene der Stufen B bis D (Bericht 20, 4.1). */
export const SPELLING_PHENOMENA = [
  "auslaut",
  "umlaut",
  "langes-i",
  "i-ohne-e",
  "doppelkonsonant",
  "ck",
  "tz",
  "s-laut",
  "dehnungs-h",
  "doppelvokal",
  "fuge",
  "wortbaustein",
] as const;
export type SpellingPhenomenon = (typeof SPELLING_PHENOMENA)[number];

export const SPELLING_PHENOMENON_LABELS: Record<SpellingPhenomenon, string> = {
  auslaut: "d/t, g/k, b/p am Ende",
  umlaut: "ä/äu",
  "langes-i": "langes i (ie)",
  "i-ohne-e": "i ohne e (Merkwort)",
  doppelkonsonant: "Doppelkonsonant",
  ck: "ck",
  tz: "tz",
  "s-laut": "s, ss, ß",
  "dehnungs-h": "Dehnungs-h",
  doppelvokal: "Doppelvokal",
  fuge: "Fuge",
  wortbaustein: "Wortbaustein",
};

export const SPELLING_STRATEGIES = [
  "mitsprechen",
  "silbieren",
  "verlaengern",
  "ableiten",
  "zerlegen",
  "merken",
] as const;
export type SpellingStrategyName = (typeof SPELLING_STRATEGIES)[number];

export const SPELLING_STRATEGY_LABELS: Record<SpellingStrategyName, string> = {
  mitsprechen: "Mitsprechen",
  silbieren: "Silbieren",
  verlaengern: "Verlängern",
  ableiten: "Ableiten",
  zerlegen: "Zerlegen",
  merken: "Merken",
};

/** Strategien, die nur mit einem Beweiswort eine Aufgabe ergeben. */
const STRATEGIES_WITH_PROOF: ReadonlySet<SpellingStrategyName> = new Set([
  "verlaengern",
  "ableiten",
]);

export const CORE_WORD_LEVELS = [
  "Grundlagen",
  "Aufbau",
  "Sekundarstufe",
] as const;

export const CORE_WORD_PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "other",
] as const;

const ARTICLES = ["der", "die", "das"] as const;

const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
  .max(80);
const wordSchema = z
  .string()
  .regex(/^[\p{L}-]+$/u, { message: "Ein Kernwort ist ein einzelnes Wort." })
  .max(40);

const spotSchema = z
  .object({
    /** Erster Buchstabe der Stelle im Wort, ab 0. */
    index: z.number().int().min(0).max(39),
    /** Die Buchstaben an der Stelle, genau wie im Wort („d“, „ie“, „rr“). */
    letters: z.string().min(1).max(4),
    phenomenon: z.enum(SPELLING_PHENOMENA),
    strategy: z.enum(SPELLING_STRATEGIES),
    /** Beweiswort für Verlängern und Ableiten („Hunde“, „Baum“). */
    proof: wordSchema.optional(),
    /** Erwartete Falschschreibung an der Stelle; leer = Buchstabe fehlt. */
    confusion: z.string().max(4),
  })
  .strict();

export type CoreWordSpot = z.infer<typeof spotSchema>;

export const coreWordEntrySchema = z
  .object({
    /** Stabil über Revisionen; trägt später den Lernstand. */
    id: slugSchema,
    word: wordSchema,
    partOfSpeech: z.enum(CORE_WORD_PARTS_OF_SPEECH),
    /** Nur bei Nomen, dort Pflicht. */
    article: z.enum(ARTICLES).optional(),
    level: z.enum(CORE_WORD_LEVELS),
    /** Zielwort mit dem Phänomen oder Kontrastwort zur Entscheidung (Bericht 20, 7.2). */
    role: z.enum(["target", "contrast"]),
    /** Silben mit Bindestrich („Bie-ne“); freiwillig. */
    syllables: z.string().max(50).optional(),
    spots: z.array(spotSchema).min(1).max(4),
    /** Kennung eines Kontrastworts im selben Paket; nur bei Zielwörtern. */
    contrast: slugSchema.optional(),
    /** Beispielsatz, enthält das Wort genau so. */
    sentence: z.string().trim().min(1).max(160),
  })
  .strict()
  .superRefine((entry, context) => {
    for (const issue of coreWordEntryProblems(entry)) {
      context.addIssue({ code: "custom", ...issue });
    }
  });

export type CoreWordEntry = z.infer<typeof coreWordEntrySchema>;

type Problem = { path: (string | number)[]; message: string };

function coreWordEntryProblems(entry: CoreWordEntry): Problem[] {
  const problems: Problem[] = [];
  if (entry.partOfSpeech === "noun" && entry.article === undefined) {
    problems.push({
      path: ["article"],
      message: "Ein Nomen braucht einen Artikel.",
    });
  }
  if (entry.partOfSpeech !== "noun" && entry.article !== undefined) {
    problems.push({
      path: ["article"],
      message: "Nur Nomen haben einen Artikel.",
    });
  }
  if (
    entry.syllables !== undefined &&
    entry.syllables.replaceAll("-", "") !== entry.word
  ) {
    problems.push({
      path: ["syllables"],
      message: "Die Silben ergeben zusammen nicht das Wort.",
    });
  }
  if (entry.role === "contrast" && entry.contrast !== undefined) {
    problems.push({
      path: ["contrast"],
      message: "Ein Kontrastwort verweist nicht selbst auf ein Kontrastwort.",
    });
  }
  if (!wordsOf(tokenizeText(entry.sentence)).includes(entry.word)) {
    problems.push({
      path: ["sentence"],
      message: `Der Satz enthält „${entry.word}“ nicht genau so.`,
    });
  }
  let previousEnd = 0;
  [...entry.spots]
    .map((spot, position) => ({ spot, position }))
    .sort((left, right) => left.spot.index - right.spot.index)
    .forEach(({ spot, position }) => {
      const path = ["spots", position];
      const end = spot.index + spot.letters.length;
      if (entry.word.slice(spot.index, end) !== spot.letters) {
        problems.push({
          path: [...path, "letters"],
          message: `An Stelle ${spot.index} steht nicht „${spot.letters}“.`,
        });
      }
      if (spot.index < previousEnd) {
        problems.push({
          path: [...path, "index"],
          message: "Stellen überlappen sich.",
        });
      }
      previousEnd = Math.max(previousEnd, end);
      if (spot.confusion === spot.letters) {
        problems.push({
          path: [...path, "confusion"],
          message: "Die Verwechslung gleicht der richtigen Schreibung.",
        });
      }
      if (STRATEGIES_WITH_PROOF.has(spot.strategy) && !spot.proof) {
        problems.push({
          path: [...path, "proof"],
          message: `${SPELLING_STRATEGY_LABELS[spot.strategy]} braucht ein Beweiswort.`,
        });
      }
    });
  return problems;
}

/** Paketweite Regeln: Kennungen, Wörter und Kontrastverweise. */
export function coreWordPackageProblems(
  entries: readonly CoreWordEntry[],
): Problem[] {
  const problems: Problem[] = [];
  const roles = new Map<string, CoreWordEntry["role"]>();
  const words = new Set<string>();
  entries.forEach((entry, position) => {
    if (words.has(entry.word)) {
      problems.push({
        path: ["entries", position, "word"],
        message: `„${entry.word}“ kommt doppelt vor.`,
      });
    }
    words.add(entry.word);
    roles.set(entry.id, entry.role);
  });
  entries.forEach((entry, position) => {
    if (entry.contrast === undefined) return;
    if (roles.get(entry.contrast) !== "contrast") {
      problems.push({
        path: ["entries", position, "contrast"],
        message: `„${entry.contrast}“ ist kein Kontrastwort in diesem Paket.`,
      });
    }
  });
  return problems;
}

/** Vorschlag einer Stelle aus einem Regelmuster, ohne Beweiswort. */
export type CoreWordSpotSuggestion = Omit<CoreWordSpot, "proof">;

type Pattern = {
  regex: RegExp;
  phenomenon: SpellingPhenomenon;
  strategy: SpellingStrategyName;
  confusion: (letters: string) => string;
};

const VOWELS = "aeiouäöü";

/**
 * Regelmuster für Stellenvorschläge. Sie raten; was sie vorschlagen, gilt erst
 * nach der Prüfung. Bei Einsilbern zeigt Silbieren erst nach dem Verlängern
 * etwas, die Strategie bleibt trotzdem „Silbieren“ (Bericht 20, 4.1, Stufe B).
 */
const PATTERNS: readonly Pattern[] = [
  {
    regex: /äu/gu,
    phenomenon: "umlaut",
    strategy: "ableiten",
    confusion: () => "eu",
  },
  {
    regex: /ä(?!u)/gu,
    phenomenon: "umlaut",
    strategy: "ableiten",
    confusion: () => "e",
  },
  {
    regex: /ie/gu,
    phenomenon: "langes-i",
    strategy: "silbieren",
    confusion: () => "i",
  },
  {
    regex: /ck/gu,
    phenomenon: "ck",
    strategy: "silbieren",
    confusion: () => "k",
  },
  {
    regex: /tz/gu,
    phenomenon: "tz",
    strategy: "silbieren",
    confusion: () => "z",
  },
  {
    regex: /ß/gu,
    phenomenon: "s-laut",
    strategy: "merken",
    confusion: () => "ss",
  },
  {
    regex: /([bdfgklmnprst])\1/gu,
    phenomenon: "doppelkonsonant",
    strategy: "silbieren",
    confusion: (letters) => letters.slice(1),
  },
  {
    regex: new RegExp(`(?<=[${VOWELS}])h(?=[lmnr])`, "gu"),
    phenomenon: "dehnungs-h",
    strategy: "merken",
    confusion: () => "",
  },
  {
    regex: /(aa|ee|oo)/gu,
    phenomenon: "doppelvokal",
    strategy: "merken",
    confusion: (letters) => letters.slice(1),
  },
  {
    regex: /(?<=\p{L})[dgb]$/gu,
    phenomenon: "auslaut",
    strategy: "verlaengern",
    confusion: (letters) => ({ d: "t", g: "k", b: "p" })[letters] ?? "",
  },
];

/** Schlägt Stellen aus Regelmustern vor, nach Position sortiert. */
export function suggestCoreWordSpots(word: string): CoreWordSpotSuggestion[] {
  const lower = word.toLocaleLowerCase("de-DE");
  const suggestions: CoreWordSpotSuggestion[] = [];
  for (const pattern of PATTERNS) {
    for (const match of lower.matchAll(pattern.regex)) {
      const index = match.index;
      const letters = word.slice(index, index + match[0].length);
      const overlaps = suggestions.some(
        (other) =>
          index < other.index + other.letters.length &&
          other.index < index + letters.length,
      );
      if (overlaps) continue;
      suggestions.push({
        index,
        letters,
        phenomenon: pattern.phenomenon,
        strategy: pattern.strategy,
        confusion: pattern.confusion(match[0]),
      });
    }
  }
  return suggestions.sort((left, right) => left.index - right.index);
}

function spotKey(spot: Pick<CoreWordSpot, "index" | "letters" | "phenomenon">) {
  return `${spot.index}:${spot.letters}:${spot.phenomenon}`;
}

/**
 * Abweichungen zwischen eingetragenen Stellen und Vorschlag: Stellen, die
 * kein Muster vorschlägt (`extra`), und Vorschläge ohne Eintrag (`missing`).
 * Beides kann richtig sein (Fuge, Merkwort); die Prüfung entscheidet.
 */
export function coreWordSpotDeviations(entry: CoreWordEntry): {
  extra: CoreWordSpot[];
  missing: CoreWordSpotSuggestion[];
} {
  const suggested = suggestCoreWordSpots(entry.word);
  const suggestedKeys = new Set(suggested.map(spotKey));
  const enteredKeys = new Set(entry.spots.map(spotKey));
  return {
    extra: entry.spots.filter((spot) => !suggestedKeys.has(spotKey(spot))),
    missing: suggested.filter((spot) => !enteredKeys.has(spotKey(spot))),
  };
}

/** Das Wort mit markierten Stellen: „Hun[d]“, „L[ie][d]“. */
export function markedCoreWord(
  word: string,
  spots: readonly Pick<CoreWordSpot, "index" | "letters">[],
): string {
  let result = "";
  let cursor = 0;
  for (const spot of [...spots].sort((a, b) => a.index - b.index)) {
    result += `${word.slice(cursor, spot.index)}[${spot.letters}]`;
    cursor = spot.index + spot.letters.length;
  }
  return result + word.slice(cursor);
}

function describeSpot(
  spot: Pick<
    CoreWordSpot,
    "letters" | "phenomenon" | "strategy" | "confusion"
  > & { proof?: string | undefined },
): string {
  const parts = [
    `${spot.letters}: ${SPELLING_PHENOMENON_LABELS[spot.phenomenon]}`,
    SPELLING_STRATEGY_LABELS[spot.strategy],
  ];
  if (spot.proof) parts.push(`Beweis ${spot.proof}`);
  parts.push(spot.confusion ? `statt ${spot.confusion}` : "fehlt oft");
  return parts.join(", ");
}

const PART_OF_SPEECH_LABELS: Record<
  (typeof CORE_WORD_PARTS_OF_SPEECH)[number],
  string
> = { noun: "Nomen", verb: "Verb", adjective: "Adjektiv", other: "anderes" };

function cell(text: string) {
  return text.replaceAll("|", "\\|");
}

/**
 * Prüftabelle eines Kernwortpakets als Markdown (Prüfansicht ohne App,
 * Red-Team-Kürzung zu R20-2). Eine Zeile je Wort; die letzte Spalte nennt,
 * wo die eingetragenen Stellen vom Regelmuster abweichen.
 */
export function coreWordReviewMarkdown(pkg: {
  id: string;
  revision: number;
  title: string;
  review: { at: string; by: string } | null;
  entries: readonly CoreWordEntry[];
}): string {
  const byId = new Map(pkg.entries.map((entry) => [entry.id, entry]));
  const rows = pkg.entries.map((entry, position) => {
    const { extra, missing } = coreWordSpotDeviations(entry);
    const deviations = [
      ...extra.map((spot) => `ohne Muster: ${spot.letters}`),
      ...missing.map((spot) => `Muster schlägt vor: ${describeSpot(spot)}`),
    ];
    const contrast = entry.contrast
      ? byId.get(entry.contrast)?.word
      : undefined;
    return [
      String(position + 1),
      `${entry.article ? `${entry.article} ` : ""}${markedCoreWord(entry.word, entry.spots)}`,
      entry.role === "target" ? "Ziel" : "Kontrast",
      `${PART_OF_SPEECH_LABELS[entry.partOfSpeech]}, ${entry.level}`,
      entry.spots.map(describeSpot).join("; "),
      contrast ?? "–",
      entry.sentence,
      deviations.length > 0 ? deviations.join("; ") : "–",
    ]
      .map(cell)
      .join(" | ");
  });
  return [
    `# Prüftabelle: ${pkg.title}`,
    "",
    `Paket \`${pkg.id}\`, Revision ${pkg.revision}. Geprüft: ${
      pkg.review ? `${pkg.review.at}, ${pkg.review.by}` : "offen"
    }.`,
    "",
    "Erzeugt aus `content/pakete/` mit `coreWordReviewMarkdown()`; nicht von Hand ändern.",
    "In eckigen Klammern steht die schwierige Stelle. Je Zeile prüfen: Stelle, Strategie, Beweiswort,",
    "Verwechslung, Kontrastwort, Satz. Die letzte Spalte nennt Abweichungen vom Regelmuster.",
    "",
    "| Nr. | Wort | Rolle | Wortart, Niveau | Stellen | Kontrast | Satz | Regelmuster |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows.map((row) => `| ${row} |`),
    "",
  ].join("\n");
}
