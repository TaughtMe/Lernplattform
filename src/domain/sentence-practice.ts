import { normalizeWordCharacters } from "./answer-normalization";
import {
  isCommaSkill,
  skillNeedsComma,
  type ContentPackage,
  type SentenceEntry,
  type SentenceSkill,
  type SentencesPackage,
} from "./content-package";
import {
  alignWords,
  commaPositions,
  layoutText,
  tokenizeText,
  wordsOf,
  type WordResult,
} from "./text-compare";

/**
 * Satzformate für Großschreibung, das/dass (Entscheidung 91) und Komma (Vorschau,
 * docs/umsetzungsplan-grossschreibung-das-dass.md). Freies Üben: Nichts wird
 * gespeichert, keine Box ändert sich (W-1 bis W-8). Sätze kommen nur aus
 * geprüften Paketen, nie zur Laufzeit erzeugt (Entscheidung 61).
 */

/** Seite der Satzformate (Freigabebereich `saetze`). */
export const SENTENCES_PATH = "/frei/german/saetze";

export type SentenceFormat = "choose" | "gap" | "dictation" | "commas";

export const SENTENCE_FORMATS: readonly SentenceFormat[] = [
  "choose",
  "gap",
  "dictation",
];

/** Beim Komma fehlt kein Wort und das Diktat wertet keine Satzzeichen. */
const COMMA_FORMATS: readonly SentenceFormat[] = ["choose", "commas"];

export const SENTENCE_FORMAT_LABELS: Record<SentenceFormat, string> = {
  choose: "Entscheide im Satz",
  gap: "Lückensatz",
  dictation: "Hören und schreiben",
  commas: "Kommas setzen",
};

export const SENTENCE_FORMAT_HINTS: Record<SentenceFormat, string> = {
  choose: "Tippe das Wort an, das in die Lücke passt.",
  gap: "Schreib das fehlende Wort in die Lücke.",
  dictation: "Hör dir den Satz an und schreib ihn ganz auf.",
  commas:
    "Tippe jedes Wort an, nach dem ein Komma steht. Manche Sätze brauchen keins.",
};

/** Die Aufgabe in einem Satz; beim Komma geht es um eine Stelle, kein Wort. */
export function formatHint(
  pkg: Pick<SentencesPackage, "entries">,
  format: SentenceFormat,
): string {
  return format === "choose" && isCommaPackage(pkg)
    ? "Steht an der markierten Stelle ein Komma?"
    : SENTENCE_FORMAT_HINTS[format];
}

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
  "KO-1":
    "Und-Probe: Passt an der Stelle das Wort und? Dann ist es eine Aufzählung und du setzt ein Komma.",
  "KO-2":
    "Steht zwischen den Teilen einer Aufzählung schon und oder oder? Dann setzt du davor kein Komma.",
  "KO-3":
    "Verbinden aber oder sondern zwei Teile? Dann setzt du davor ein Komma.",
  "KO-4":
    "Verbprobe: Suche links und rechts von der Stelle ein gebeugtes Verb wie kommt, hat oder ist. Hat jede Seite ein eigenes? Dann setzt du ein Komma.",
  "KO-5":
    "Verbprobe: Suche links und rechts von der Stelle ein gebeugtes Verb wie kommt, hat oder ist. Hat nur eine Seite eins? Dann setzt du kein Komma.",
  "KO-6":
    "Und-Probe: Passt an der Stelle das Wort und nicht? Dann ist es keine Aufzählung und du setzt kein Komma.",
};

export function isSentencesPackage(
  pkg: ContentPackage,
): pkg is SentencesPackage {
  return pkg.kind === "sentences";
}

/** Kommapakete gehören zum Freigabebereich `kommas`. */
export function isCommaPackage(
  pkg: Pick<SentencesPackage, "entries">,
): boolean {
  return pkg.entries.some((entry) => isCommaSkill(primaryFocus(entry).skill));
}

export function formatsForPackage(
  pkg: Pick<SentencesPackage, "entries">,
): readonly SentenceFormat[] {
  return isCommaPackage(pkg) ? COMMA_FORMATS : SENTENCE_FORMATS;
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
 * und klein. Komma: „Komma“ und „kein Komma“. Die Reihenfolge ist fest, damit sie nichts verrät.
 */
export function choiceOptions(entry: SentenceEntry): {
  options: [string, string];
  correct: string;
} {
  const focus = primaryFocus(entry);
  if (isCommaSkill(focus.skill)) {
    const options: [string, string] = ["Komma", "kein Komma"];
    return { options, correct: options[skillNeedsComma(focus.skill) ? 0 : 1] };
  }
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

/**
 * Der Satz in zwei Teilen um die Kommastelle. Ein Komma an der Stelle fehlt,
 * andere Kommas bleiben stehen.
 */
export function splitAtCommaPlace(entry: SentenceEntry): [string, string] {
  const place = primaryFocus(entry).index;
  const parts: [string, string] = ["", ""];
  let side: 0 | 1 = 0;
  const tokens = layoutText(entry.text);
  tokens.forEach((token, position) => {
    if (token.kind === "word" && token.index === place) side = 1;
    const next = tokens[position + 1];
    const commaAtPlace =
      token.text === "," && next?.kind === "word" && next.index === place;
    if (commaAtPlace) return;
    const space = token.spaceBefore && parts[side] !== "" ? " " : "";
    parts[side] += space + token.text;
  });
  return parts;
}

/** Wörter zum Antippen beim Kommasetzen, ohne Kommas; Schlusszeichen am Wort. */
export function wordsWithoutCommas(text: string): string[] {
  const words: string[] = [];
  for (const token of layoutText(text)) {
    if (token.kind === "word") words.push(token.text);
    else if (token.text !== "," && words.length > 0) {
      words[words.length - 1] += token.text;
    }
  }
  return words;
}

export type CommaCheck = { correct: boolean; hint: string };

/**
 * Kommasetzen: Alle Kommas müssen stimmen, keins darf zu viel sein.
 * `placed` nennt wie `focus.index` das Wort nach dem Komma. Der Hinweis gehört
 * zur ersten falschen Stelle im Satz.
 */
export function checkCommas(
  entry: SentenceEntry,
  placed: ReadonlySet<number>,
): CommaCheck {
  const expected = new Set(commaPositions(entry.text));
  const words = sentenceWords(entry.text);
  const wrong = words.findIndex(
    (_, index) => expected.has(index) !== placed.has(index),
  );
  if (wrong === -1) return { correct: true, hint: "" };
  const focus = entry.focus.find((item) => item.index === wrong);
  if (focus) return { correct: false, hint: SENTENCE_PROBES[focus.skill] };
  if (words[wrong] === "und" || words[wrong] === "oder") {
    return { correct: false, hint: SENTENCE_PROBES["KO-2"] };
  }
  return {
    correct: false,
    hint: `Zwischen „${words[wrong - 1]}“ und „${words[wrong]}“ steht kein Komma.`,
  };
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
