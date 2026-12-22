import { normalizeWordCharacters } from "./answer-normalization";
import type {
  ContentPackage,
  SentenceEntry,
  SentenceSkill,
  SentencesPackage,
} from "./content-package";
import {
  alignWords,
  layoutText,
  tokenizeText,
  wordsOf,
  type WordResult,
} from "./text-compare";

/**
 * Satzformate für Großschreibung und das/dass (Entscheidung 91,
 * docs/umsetzungsplan-grossschreibung-das-dass.md). Freies Üben: Nichts wird
 * gespeichert, keine Box ändert sich (W-1 bis W-8). Sätze kommen nur aus
 * geprüften Paketen, nie zur Laufzeit erzeugt (Entscheidung 61).
 */

/** Seite der Satzformate (Freigabebereich `saetze`). */
export const SENTENCES_PATH = "/frei/german/saetze";

export type SentenceFormat = "choose" | "gap" | "dictation";

export const SENTENCE_FORMATS: readonly SentenceFormat[] = [
  "choose",
  "gap",
  "dictation",
];

export const SENTENCE_FORMAT_LABELS: Record<SentenceFormat, string> = {
  choose: "Entscheide im Satz",
  gap: "Lückensatz",
  dictation: "Hören und schreiben",
};

export const SENTENCE_FORMAT_HINTS: Record<SentenceFormat, string> = {
  choose: "Tippe das Wort an, das in die Lücke passt.",
  gap: "Schreib das fehlende Wort in die Lücke.",
  dictation: "Hör dir den Satz an und schreib ihn ganz auf.",
};

/** Sätze je Runde. */
export const SENTENCE_ROUND_SIZE = 10;

/** Satzdiktat nur mit kurzen Sätzen (Bericht 31: Arbeitsgedächtnis, Tipplast). */
export const DICTATION_MAX_WORDS = 6;

/**
 * Die Probe je Teilkompetenz (Plan, Abschnitt 4). Sie nennt, was hilft,
 * nie eine Ursache. Einzige Stelle für diese Texte.
 */
export const SENTENCE_PROBES: Record<SentenceSkill, string> = {
  "GS-1": "Am Satzanfang schreibst du groß.",
  "GS-2":
    "Artikelprobe: Kannst du der, die oder das davorsetzen? Dann ist es ein Nomen und wird großgeschrieben.",
  "GS-3":
    "Wörter auf -ung, -heit, -keit, -nis, -schaft und -tum sind Nomen. Sie werden großgeschrieben.",
  "GS-4":
    "Begleiterprobe: Gehört ein Begleiter wie beim, zum, das, etwas oder nichts zu diesem Wort? Dann wird es großgeschrieben.",
  "GS-5":
    "Probe: Sagt das Wort, was jemand tut, wie etwas ist oder wann etwas passiert, und gehört kein Begleiter dazu? Dann schreibst du es klein.",
  "GS-6":
    "Begleiterprobe: Der Begleiter gehört zum Nomen dahinter, zum Beispiel: das neue Trikot. Das Wort dazwischen wird kleingeschrieben.",
  "DD-1":
    "Ersatzprobe: Passt dieses, jenes oder welches? Dann schreibst du das.",
  "DD-2":
    "Ersatzprobe: Passt weder dieses noch jenes noch welches? Dann schreibst du dass.",
};

export function isSentencesPackage(
  pkg: ContentPackage,
): pkg is SentencesPackage {
  return pkg.kind === "sentences";
}

export function sentenceWords(text: string): string[] {
  return wordsOf(tokenizeText(text));
}

/** Sätze, die für ein Format taugen. */
export function entriesForFormat(
  pkg: Pick<SentencesPackage, "entries">,
  format: SentenceFormat,
): SentenceEntry[] {
  if (format !== "dictation") return [...pkg.entries];
  return pkg.entries.filter(
    (entry) => sentenceWords(entry.text).length <= DICTATION_MAX_WORDS,
  );
}

/** Bis zu zehn Sätze in zufälliger Reihenfolge (Fisher-Yates). */
export function pickRoundEntries(
  entries: readonly SentenceEntry[],
  random: () => number = Math.random,
  size = SENTENCE_ROUND_SIZE,
): SentenceEntry[] {
  const pool = [...entries];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [pool[index], pool[other]] = [pool[other]!, pool[index]!];
  }
  return pool.slice(0, size);
}

/** Richtig weiter, falsch ans Ende der Runde (wie die Englisch-Themen). */
export function advanceSentenceQueue(
  queue: readonly number[],
  correct: boolean,
): number[] {
  const [current, ...rest] = queue;
  if (current === undefined) return [];
  return correct ? rest : [...rest, current];
}

/** Die Stelle, um die es in Entscheiden und Lückensatz geht. */
export function primaryFocus(entry: SentenceEntry) {
  return entry.focus[0]!;
}

export type SentenceSegment = {
  text: string;
  spaceBefore: boolean;
  /** Die Lücke: Ihr Text wird nicht gezeigt. */
  gap: boolean;
};

/**
 * Der Satz in Stücken für die Anzeige; das Wort an `gapIndex` ist die Lücke.
 * Die Lücke verrät weder Länge noch Groß- oder Kleinschreibung.
 */
export function sentenceSegments(
  text: string,
  gapIndex?: number,
): SentenceSegment[] {
  return layoutText(text).map((token) => ({
    text: token.text,
    spaceBefore: token.spaceBefore,
    gap: token.kind === "word" && token.index === gapIndex,
  }));
}

function capitalize(word: string) {
  const [first = "", ...rest] = Array.from(word);
  return first.toLocaleUpperCase("de-DE") + rest.join("");
}

/**
 * Zwei Wahlmöglichkeiten für „Entscheide im Satz“. das/dass: beide in der
 * Schreibung der Stelle (am Satzanfang groß). Großschreibung: das Wort groß
 * und klein. Die Reihenfolge ist fest, damit sie nichts verrät.
 */
export function choiceOptions(entry: SentenceEntry): {
  options: [string, string];
  correct: string;
} {
  const focus = primaryFocus(entry);
  const correct = sentenceWords(entry.text)[focus.index]!;
  if (focus.skill === "DD-1" || focus.skill === "DD-2") {
    const upper = correct !== correct.toLocaleLowerCase("de-DE");
    const options: [string, string] = upper ? ["Das", "Dass"] : ["das", "dass"];
    return { options, correct };
  }
  return {
    options: [capitalize(correct), correct.toLocaleLowerCase("de-DE")],
    correct,
  };
}

/**
 * Hinweiswort für den Lückensatz zur Großschreibung: Ohne es wäre das
 * fehlende Wort nicht zu erraten. In Großbuchstaben verrät es weder groß noch
 * klein. Bei das/dass gibt es keinen Hinweis; die Lücke ist die Aufgabe.
 */
export function gapHint(entry: SentenceEntry): string | undefined {
  const focus = primaryFocus(entry);
  if (focus.skill === "DD-1" || focus.skill === "DD-2") return undefined;
  return sentenceWords(entry.text)[focus.index]!.toLocaleUpperCase("de-DE");
}

export type WordCheck = "richtig" | "gross-klein" | "falsch";

/** Ein Wort: Groß- und Kleinschreibung zählt, Leerraum am Rand nicht. */
export function checkWord(expected: string, actual: string): WordCheck {
  const want = normalizeWordCharacters(expected.trim());
  const got = normalizeWordCharacters(actual.trim());
  if (want === got) return "richtig";
  if (want.toLocaleLowerCase("de-DE") === got.toLocaleLowerCase("de-DE")) {
    return "gross-klein";
  }
  return "falsch";
}

export type DictationCheck = {
  correct: boolean;
  /** Nur die Abweichungen, in Satzreihenfolge. */
  mistakes: WordResult[];
};

/**
 * Satzdiktat: Alle Wörter müssen stimmen, mit Groß- und Kleinschreibung.
 * Satzzeichen zählen nicht (sonst übte S3 das Komma, Stufe F).
 */
export function checkDictation(
  expected: string,
  actual: string,
): DictationCheck {
  const mistakes = alignWords(
    sentenceWords(expected),
    sentenceWords(actual),
  ).filter((result) => result.kind !== "richtig");
  return { correct: mistakes.length === 0, mistakes };
}

/** Die Probe zur ersten falschen Stelle; sonst ein allgemeiner Hinweis. */
export function dictationHint(
  entry: SentenceEntry,
  mistakes: readonly WordResult[],
): string {
  const wrong = new Set(
    mistakes
      .map((result) => result.expectedIndex)
      .filter((index): index is number => index !== undefined),
  );
  const focus = entry.focus.find((item) => wrong.has(item.index));
  if (focus) return SENTENCE_PROBES[focus.skill];
  if (mistakes.some((result) => result.kind === "gross-klein")) {
    return "Schau auf Groß- und Kleinschreibung.";
  }
  return "Vergleiche deinen Satz Wort für Wort.";
}
